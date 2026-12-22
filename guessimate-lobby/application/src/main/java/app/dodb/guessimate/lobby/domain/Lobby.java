package app.dodb.guessimate.lobby.domain;


import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.Emoji;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.Trick;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.UserRole;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.event.Event;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATION_COMPLETED;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static java.util.Objects.requireNonNull;
import static java.util.function.Predicate.not;

public class Lobby {

    /**
     * Between everyone being in and the reveal: time to see the last card land, or to take yours back.
     */
    static final Duration REVEAL_PAUSE = Duration.ofSeconds(3);

    private final LobbyState state;
    private final List<Event> events = new ArrayList<>();

    public Lobby(LobbyState state) {
        this.state = requireNonNull(state);
    }

    public Lobby(SessionId sessionId, DeckTO deck) {
        this(new LobbyState(
            sessionId,
            deck,
            null,
            true,
            null,
            TimerDuration.DISABLED,
            true,
            true,
            null,
            null,
            null,
            ESTIMATING,
            new ArrayList<>()
        ));
        record(new LobbyCreatedEvent(sessionId.value()));
    }

    public void connect(UserId userId, String username, String cardBack) {
        record(new UserConnectedEvent(sessionId(), userId.value(), username, cardBack));
        state.getAutoJoinRole().ifPresent(userRole -> setUserRole(userId, userRole));
    }

    public void disconnect(UserId userId) {
        var user = state.findUserBy(userId);
        record(new UserDisconnectedEvent(sessionId(), user.userId().value()));
    }

    public void setUserRole(UserId userId, UserRole role) {
        var user = state.findUserBy(userId);
        switch (role) {
            case ESTIMATOR -> {
                if (user.isEstimator()) {
                    return;
                }
                record(new UserRoleSetEvent(sessionId(), userId.value(), ESTIMATOR));
            }
            case OBSERVER -> {
                if (user.isObserver()) {
                    return;
                }
                clearEstimate(userId);
                record(new UserRoleSetEvent(sessionId(), user.userId().value(), OBSERVER));
            }
        }
    }

    public void setUserName(UserId userId, String username) {
        var user = state.findUserBy(userId);
        if (user.hasUsername(username)) {
            return;
        }
        record(new UsernameSetEvent(sessionId(), userId.value(), username));
    }

    public void setCardBack(UserId userId, String cardBack) {
        var user = state.findUserBy(userId);
        if (user.hasCardBack(cardBack)) {
            return;
        }
        record(new CardBackSetEvent(sessionId(), userId.value(), cardBack));
    }

    public void setEstimate(UserId userId, String estimate, Trick trick, Instant now) {
        if (state.getStatus() != ESTIMATING) {
            return;
        }
        if (!state.getDeck().contains(estimate)) {
            return;
        }

        var user = state.findUserBy(userId);
        if (user.hasEstimate(estimate)) {
            return;
        }
        record(new EstimateSetEvent(sessionId(), userId.value(), estimate, state.isTrickThrows() && trick != null ? trick : GLIDE, now));
        if (user.isEstimator() && state.getRevealAt().isPresent()) {
            scheduleReveal(now);
        }
    }

    public void clearAllEstimates() {
        state.getUserIds().forEach(this::clearEstimate);
    }

    public void clearEstimate(UserId userId) {
        var user = state.findUserBy(userId);
        if (user.estimate().isEmpty()) {
            return;
        }
        record(new EstimateClearedEvent(sessionId(), user.userId().value()));
    }

    public void startEstimation(Instant now) {
        clearAllEstimates();
        clearAllReactions();
        record(new EstimationStartedEvent(sessionId(), state.getTimerDuration().calculateExpiryTime(now).orElse(null)));
    }

    /**
     * Schedules or cancels the reveal, and stops a timer that ended without votes. Returns whether to complete the
     * estimation now.
     */
    public boolean checkReveal(Instant now) {
        if (state.getStatus() != ESTIMATING) {
            return false;
        }

        boolean everyoneVoted = state.isAutoReveal() && state.allEstimatorsHaveVoted();
        var revealAt = state.getRevealAt();
        if (everyoneVoted && revealAt.isPresent()) {
            // The timer no longer matters: it would only cut the countdown short
            return !now.isBefore(revealAt.get());
        }
        if (revealAt.isPresent()) {
            record(new RevealCancelledEvent(sessionId()));
        }

        if (state.isTimerExpired(now)) {
            if (votes().isEmpty()) {
                stopTimer();
                return false;
            }
            return true;
        }
        if (everyoneVoted) {
            scheduleReveal(now);
        }
        return false;
    }

    private void scheduleReveal(Instant now) {
        record(new RevealScheduledEvent(sessionId(), now.plus(REVEAL_PAUSE)));
    }

    /**
     * Nobody voted in time: the round stays open without a timer, until the next one starts it again.
     */
    private void stopTimer() {
        record(new EstimationStartedEvent(sessionId(), null));
    }

    /**
     * The cards on the table, or empty when there's nothing to reveal.
     */
    public Optional<Votes> votes() {
        if (state.getStatus() != ESTIMATING) {
            return Optional.empty();
        }
        List<String> estimates = state.getUsers().stream()
            .filter(User::isEstimator)
            .map(User::estimate)
            .flatMap(Optional::stream)
            .toList();
        if (estimates.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new Votes(state.getDeck(), estimates, state.votingTime()));
    }

    public void completeEstimation(EstimationId estimationId, Votes votes) {
        record(new EstimationCompletedEvent(sessionId(), estimationId.value(), votes.estimates()));
    }

    public void setDeck(DeckTO deck) {
        if (state.getDeck().equals(deck)) {
            return;
        }
        clearAllEstimates();
        record(new DeckSetEvent(sessionId(), deck));
    }

    public void setTabletop(String tabletop) {
        if (state.hasTabletop(tabletop)) {
            return;
        }
        record(new TabletopSetEvent(sessionId(), tabletop));
    }

    public void setAutoJoin(UserRole role) {
        if (state.hasAutoJoinRole(role)) {
            return;
        }
        record(new AutoJoinUpdatedEvent(sessionId(), role));
    }

    public void setAutoReveal(boolean enabled) {
        if (state.isAutoReveal() == enabled) {
            return;
        }
        record(enabled
            ? new AutoRevealEnabledEvent(sessionId())
            : new AutoRevealDisabledEvent(sessionId()));
    }

    public void setTimerDuration(TimerDuration duration, Instant now) {
        if (state.getTimerDuration() == duration) {
            return;
        }
        record(new TimerDurationSetEvent(sessionId(), duration));
        if (state.getStatus() == ESTIMATING) {
            record(new EstimationStartedEvent(sessionId(), state.getTimerDuration().calculateExpiryTime(now).orElse(null)));
        }
    }

    public void setReactionsEnabled(boolean enabled) {
        if (state.isReactionsEnabled() == enabled) {
            return;
        }
        record(enabled
            ? new ReactionsEnabledEvent(sessionId())
            : new ReactionsDisabledEvent(sessionId()));
    }

    public void setTrickThrows(boolean enabled) {
        if (state.isTrickThrows() == enabled) {
            return;
        }
        record(enabled
            ? new TrickThrowsEnabledEvent(sessionId())
            : new TrickThrowsDisabledEvent(sessionId()));
    }

    public void clearAllReactions() {
        state.getUserIds().forEach(this::clearReaction);
    }

    public void clearReaction(UserId userId) {
        var user = state.findUserBy(userId);
        if (user.reaction().isEmpty()) {
            return;
        }
        record(new ReactionClearedEvent(sessionId(), user.userId().value()));
    }

    public void setReaction(UserId userId, Emoji reaction) {
        if (!state.isReactionsEnabled() || state.getStatus() != ESTIMATION_COMPLETED) {
            return;
        }

        var user = state.findUserBy(userId);
        if (user.role().isEmpty()) {
            return;
        }

        if (user.hasReaction(reaction)) {
            record(new ReactionClearedEvent(sessionId(), userId.value()));
        } else {
            record(new ReactionSetEvent(sessionId(), userId.value(), reaction));
        }
    }

    public void checkActivity(Set<UserId> connectedUserIds) {
        if (state.getUserIds().isEmpty()) {
            return;
        }
        state.getUserIds().stream()
            .filter(not(connectedUserIds::contains))
            .forEach(this::disconnect);
        record(new KeepAliveEvent(sessionId()));
    }

    public List<UserId> userIds() {
        return state.getUserIds();
    }

    public List<Event> consumeEvents() {
        var copy = new ArrayList<>(events);
        events.clear();
        return copy;
    }

    public LobbyInfoSetEvent snapshotFor(UserId currentUserId) {
        return new LobbyInfoSetEvent(
            state.getSessionId().value(),
            new LobbyConfiguration(
                state.getDeck(),
                state.getTabletop().orElse(null),
                state.isAutoReveal(),
                state.getAutoJoinRole().orElse(null),
                state.getTimerDuration(),
                state.isReactionsEnabled(),
                state.isTrickThrows()
            ),
            state.getPreviousEstimationId()
                .map(EstimationId::value)
                .orElse(null),
            state.getStatus(),
            state.getUsers().stream()
                .map(user -> new UserInfo(
                    user.userId().value(),
                    user.username(),
                    user.estimate().orElse(null),
                    user.reaction().orElse(null),
                    user.role().orElse(null),
                    user.cardBack().orElse(null),
                    user.userId().equals(currentUserId)
                ))
                .toList(),
            state.getTimerExpiresAt()
                .map(Instant::toString)
                .orElse(null),
            state.getRevealAt()
                .map(Instant::toString)
                .orElse(null)
        );
    }

    private void record(LobbyEvent event) {
        state.apply(event);
        events.add(event);
    }

    public String sessionId() {
        return state.getSessionId().value();
    }
}
