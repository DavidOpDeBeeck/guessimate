package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.Countdown;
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
import app.dodb.guessimate.lobby.api.event.RandomTabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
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
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.event.Event;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static java.util.Objects.requireNonNull;
import static java.util.function.Predicate.not;

public class Lobby {

    static final Duration REVEAL_PAUSE = Duration.ofSeconds(1);

    private final LobbyState state;
    private final List<Event> events = new ArrayList<>();

    public Lobby(LobbyState state) {
        this.state = requireNonNull(state);
    }

    public Lobby(SessionId sessionId, DeckTO deck, String tabletop) {
        var configuration = new LobbyConfiguration(deck, new TabletopChoice.One(tabletop), true, AutoJoin.DISABLED, TimerDuration.DISABLED, true, true);
        this(new LobbyState(sessionId, configuration, Round.fresh(), List.of()));
        record(new LobbyCreatedEvent(sessionId.value(), configuration));
    }

    public void connect(UserId userId, Username username, String cardBack) {
        record(new UserConnectedEvent(sessionId(), userId.value(), username.value(), cardBack));
        switch (configuration().autoJoin()) {
            case DISABLED -> {
            }
            case ESTIMATOR -> setUserRole(userId, ESTIMATOR);
            case OBSERVER -> setUserRole(userId, OBSERVER);
        }
    }

    public void disconnect(UserId userId) {
        var user = state.findUserBy(userId);
        record(new UserDisconnectedEvent(sessionId(), user.userId().value()));
    }

    public void setUserRole(UserId userId, UserRole role) {
        var seat = state.findUserBy(userId).seat();
        boolean hasRole = switch (role) {
            case ESTIMATOR -> seat instanceof Seat.Playing;
            case OBSERVER -> seat instanceof Seat.Watching;
        };
        if (hasRole) {
            return;
        }
        clearEstimate(userId);
        record(new UserRoleSetEvent(sessionId(), userId.value(), role));
    }

    public void setUserName(UserId userId, Username username) {
        if (state.findUserBy(userId).username().equals(username)) {
            return;
        }
        record(new UsernameSetEvent(sessionId(), userId.value(), username.value()));
    }

    public void setCardBack(UserId userId, String cardBack) {
        if (state.findUserBy(userId).cardBack().equals(cardBack)) {
            return;
        }
        record(new CardBackSetEvent(sessionId(), userId.value(), cardBack));
    }

    public void setEstimate(UserId userId, String estimate, Trick trick, Instant now) {
        if (!(state.getRound() instanceof Round.Voting(_, var countdown))) {
            return;
        }
        if (!(state.findUserBy(userId).seat() instanceof Seat.Playing(var vote))) {
            return;
        }
        if (!configuration().deck().contains(estimate)) {
            return;
        }
        if (vote instanceof Vote.Voted(var current, _) && current.equals(estimate)) {
            return;
        }
        record(new EstimateSetEvent(sessionId(), userId.value(), estimate, configuration().trickThrows() ? trick : GLIDE, now));
        if (countdown instanceof Countdown.Running) {
            scheduleReveal(now);
        }
    }

    public void clearAllEstimates() {
        state.getUserIds().forEach(this::clearEstimate);
    }

    public void clearEstimate(UserId userId) {
        if (state.findUserBy(userId).seat() instanceof Seat.Playing(Vote.Voted _)) {
            record(new EstimateClearedEvent(sessionId(), userId.value()));
        }
    }

    public void startEstimation(Instant now, List<String> shuffledTabletops) {
        clearAllEstimates();
        clearAllReactions();
        switch (configuration().tabletop()) {
            case TabletopChoice.One _ -> {
            }
            case TabletopChoice.Random _ -> layAnotherTabletop(shuffledTabletops);
        }
        record(new EstimationStartedEvent(sessionId(), configuration().timerDuration().start(now)));
    }

    public boolean checkReveal(Instant now) {
        if (!(state.getRound() instanceof Round.Voting(var timer, var countdown))) {
            return false;
        }
        boolean everyoneIn = configuration().autoReveal() && state.everyoneVoted();
        if (countdown instanceof Countdown.Running(var revealAt)) {
            if (everyoneIn) {
                return !now.isBefore(revealAt);
            }
            record(new RevealCancelledEvent(sessionId()));
        }
        if (timer instanceof RoundTimer.Running(var expiresAt) && !now.isBefore(expiresAt)) {
            if (state.votes().isEmpty()) {
                record(new RoundTimerSetEvent(sessionId(), new RoundTimer.Off()));
                return false;
            }
            return true;
        }
        if (everyoneIn) {
            scheduleReveal(now);
        }
        return false;
    }

    private void scheduleReveal(Instant now) {
        record(new RevealScheduledEvent(sessionId(), now.plus(REVEAL_PAUSE)));
    }

    public Optional<Votes> votes() {
        if (state.getRound() instanceof Round.Revealed || state.votes().isEmpty()) {
            return Optional.empty();
        }
        var estimates = state.votes().stream()
            .map(Vote.Voted::estimate)
            .toList();
        return Optional.of(new Votes(configuration().deck(), estimates, state.turnout()));
    }

    public void completeEstimation(EstimationId estimationId) {
        record(new EstimationCompletedEvent(sessionId(), estimationId.value(), state.players()));
    }

    public void setDeck(DeckTO deck) {
        if (configuration().deck().equals(deck)) {
            return;
        }
        clearAllEstimates();
        record(new DeckSetEvent(sessionId(), deck));
    }

    public void setTabletop(String tabletop) {
        if (configuration().tabletop().equals(new TabletopChoice.One(tabletop))) {
            return;
        }
        record(new TabletopSetEvent(sessionId(), tabletop));
    }

    public void setRandomTabletop(List<String> shuffledTabletops) {
        switch (configuration().tabletop()) {
            case TabletopChoice.One _ -> layAnotherTabletop(shuffledTabletops);
            case TabletopChoice.Random _ -> {
            }
        }
    }

    private void layAnotherTabletop(List<String> shuffledTabletops) {
        var current = configuration().tabletop().id();
        var another = shuffledTabletops.stream()
            .filter(not(current::equals))
            .findFirst()
            .orElse(current);
        record(new RandomTabletopSetEvent(sessionId(), another));
    }

    public void setAutoJoin(AutoJoin autoJoin) {
        if (configuration().autoJoin() == autoJoin) {
            return;
        }
        record(new AutoJoinUpdatedEvent(sessionId(), autoJoin));
    }

    public void setAutoReveal(boolean enabled) {
        if (configuration().autoReveal() == enabled) {
            return;
        }
        record(enabled
            ? new AutoRevealEnabledEvent(sessionId())
            : new AutoRevealDisabledEvent(sessionId()));
    }

    public void setTimerDuration(TimerDuration duration, Instant now) {
        if (configuration().timerDuration() == duration) {
            return;
        }
        record(new TimerDurationSetEvent(sessionId(), duration));
        if (state.getRound() instanceof Round.Voting) {
            record(new RoundTimerSetEvent(sessionId(), duration.start(now)));
        }
    }

    public void setReactionsEnabled(boolean enabled) {
        if (configuration().reactionsEnabled() == enabled) {
            return;
        }
        record(enabled
            ? new ReactionsEnabledEvent(sessionId())
            : new ReactionsDisabledEvent(sessionId()));
    }

    public void setTrickThrows(boolean enabled) {
        if (configuration().trickThrows() == enabled) {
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
        if (state.findUserBy(userId).reaction() instanceof Reaction.Given) {
            record(new ReactionClearedEvent(sessionId(), userId.value()));
        }
    }

    public void setReaction(UserId userId, Emoji emoji) {
        if (!configuration().reactionsEnabled() || state.getRound() instanceof Round.Voting) {
            return;
        }
        var user = state.findUserBy(userId);
        if (user.seat() instanceof Seat.Undecided) {
            return;
        }
        if (user.reaction().equals(new Reaction.Given(emoji))) {
            record(new ReactionClearedEvent(sessionId(), userId.value()));
        } else {
            record(new ReactionSetEvent(sessionId(), userId.value(), emoji));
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
            sessionId(),
            configuration(),
            state.getRound(),
            state.getUsers().stream()
                .map(user -> new UserInfo(
                    user.userId().value(),
                    user.username().value(),
                    user.cardBack(),
                    user.seat(),
                    user.reaction(),
                    user.userId().equals(currentUserId)
                ))
                .toList()
        );
    }

    private void record(LobbyEvent event) {
        state.apply(event);
        events.add(event);
    }

    public String sessionId() {
        return state.getSessionId().value();
    }

    private LobbyConfiguration configuration() {
        return state.getConfiguration();
    }
}
