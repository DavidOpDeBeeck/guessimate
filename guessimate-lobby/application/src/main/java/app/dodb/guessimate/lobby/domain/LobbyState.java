package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.LobbyStatus;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRole;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.session.api.deck.DeckTO;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATION_COMPLETED;
import static java.util.Objects.requireNonNull;
import static java.util.Optional.ofNullable;

public class LobbyState {

    private final SessionId sessionId;
    private DeckTO deck;
    private String tabletop;
    private boolean autoReveal;
    private UserRole autoJoinRole;
    private boolean reactionsEnabled;
    private boolean trickThrows;
    private TimerDuration timerDuration;
    private Instant timerExpiresAt;
    private Instant revealAt;
    private EstimationId previousEstimationId;
    private LobbyStatus status;
    private final List<User> users;

    public LobbyState(SessionId sessionId,
                      DeckTO deck,
                      String tabletop,
                      boolean autoReveal,
                      UserRole autoJoinRole,
                      TimerDuration timerDuration,
                      boolean reactionsEnabled,
                      boolean trickThrows,
                      EstimationId previousEstimationId,
                      Instant timerExpiresAt,
                      Instant revealAt,
                      LobbyStatus status,
                      List<User> users) {
        this.sessionId = requireNonNull(sessionId);
        this.deck = requireNonNull(deck);
        this.tabletop = tabletop;
        this.autoReveal = autoReveal;
        this.autoJoinRole = autoJoinRole;
        this.timerDuration = requireNonNull(timerDuration);
        this.reactionsEnabled = reactionsEnabled;
        this.trickThrows = trickThrows;
        this.previousEstimationId = previousEstimationId;
        this.timerExpiresAt = timerExpiresAt;
        this.revealAt = revealAt;
        this.status = requireNonNull(status);
        this.users = requireNonNull(users);
    }

    void apply(UserConnectedEvent event) {
        users.add(new User(new UserId(event.userId()), event.username(), event.cardBack()));
    }

    void apply(UserDisconnectedEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        users.remove(user);
    }

    void apply(UserRoleSetEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.setRole(event.role());
    }

    void apply(EstimateClearedEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.clearEstimate();
    }

    void apply(UsernameSetEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.setUsername(event.username());
    }

    void apply(CardBackSetEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.setCardBack(event.cardBack());
    }

    void apply(EstimateSetEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.setEstimate(event.estimate(), event.votedAt());
    }

    void apply(EstimationStartedEvent event) {
        status = ESTIMATING;
        timerExpiresAt = event.timerExpiresAt();
    }

    void apply(EstimationCompletedEvent event) {
        status = ESTIMATION_COMPLETED;
        revealAt = null;
        previousEstimationId = new EstimationId(event.estimationId());
    }

    void apply(DeckSetEvent event) {
        deck = event.deck();
    }

    void apply(TabletopSetEvent event) {
        tabletop = event.tabletop();
    }

    void apply(AutoJoinUpdatedEvent event) {
        autoJoinRole = event.role();
    }

    void apply(AutoRevealEnabledEvent event) {
        autoReveal = true;
    }

    void apply(AutoRevealDisabledEvent event) {
        autoReveal = false;
    }

    void apply(TimerDurationSetEvent event) {
        timerDuration = event.timerDuration();
    }

    void apply(ReactionsEnabledEvent event) {
        reactionsEnabled = true;
    }

    void apply(ReactionsDisabledEvent event) {
        reactionsEnabled = false;
    }

    void apply(TrickThrowsEnabledEvent event) {
        trickThrows = true;
    }

    void apply(TrickThrowsDisabledEvent event) {
        trickThrows = false;
    }

    void apply(RevealScheduledEvent event) {
        revealAt = event.revealAt();
    }

    void apply(RevealCancelledEvent event) {
        revealAt = null;
    }

    void apply(ReactionSetEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.setReaction(event.emoji());
    }

    void apply(ReactionClearedEvent event) {
        var user = findUserBy(new UserId(event.userId()));
        user.clearReaction();
    }

    void apply(KeepAliveEvent event) {
        // do nothing for now
    }

    void apply(LobbyCreatedEvent event) {
        // State is already initialized in constructor
    }

    public void apply(LobbyEvent event) {
        switch (event) {
            case UserConnectedEvent e -> apply(e);
            case UserDisconnectedEvent e -> apply(e);
            case UserRoleSetEvent e -> apply(e);
            case EstimateClearedEvent e -> apply(e);
            case UsernameSetEvent e -> apply(e);
            case CardBackSetEvent e -> apply(e);
            case EstimateSetEvent e -> apply(e);
            case EstimationStartedEvent e -> apply(e);
            case EstimationCompletedEvent e -> apply(e);
            case DeckSetEvent e -> apply(e);
            case TabletopSetEvent e -> apply(e);
            case AutoJoinUpdatedEvent e -> apply(e);
            case AutoRevealEnabledEvent e -> apply(e);
            case AutoRevealDisabledEvent e -> apply(e);
            case TimerDurationSetEvent e -> apply(e);
            case ReactionsEnabledEvent e -> apply(e);
            case ReactionsDisabledEvent e -> apply(e);
            case TrickThrowsEnabledEvent e -> apply(e);
            case TrickThrowsDisabledEvent e -> apply(e);
            case RevealScheduledEvent e -> apply(e);
            case RevealCancelledEvent e -> apply(e);
            case ReactionSetEvent e -> apply(e);
            case ReactionClearedEvent e -> apply(e);
            case KeepAliveEvent e -> apply(e);
            case LobbyCreatedEvent e -> apply(e);
        }
    }

    public SessionId getSessionId() {
        return sessionId;
    }

    public DeckTO getDeck() {
        return deck;
    }

    /**
     * Empty as long as nobody has chosen one.
     */
    public Optional<String> getTabletop() {
        return ofNullable(tabletop);
    }

    public List<User> getUsers() {
        return users;
    }

    public List<UserId> getUserIds() {
        return users.stream()
            .map(User::userId)
            .toList();
    }

    public Optional<EstimationId> getPreviousEstimationId() {
        return ofNullable(previousEstimationId);
    }

    public LobbyStatus getStatus() {
        return status;
    }

    public boolean isAutoReveal() {
        return autoReveal;
    }

    public Optional<UserRole> getAutoJoinRole() {
        return ofNullable(autoJoinRole);
    }

    public TimerDuration getTimerDuration() {
        return timerDuration;
    }

    public boolean isReactionsEnabled() {
        return reactionsEnabled;
    }

    public boolean isTrickThrows() {
        return trickThrows;
    }

    public Optional<Instant> getRevealAt() {
        return ofNullable(revealAt);
    }

    public Optional<Instant> getTimerExpiresAt() {
        return ofNullable(timerExpiresAt);
    }

    public User findUserBy(UserId userId) {
        return users.stream()
            .filter(user -> user.hasUserId(userId))
            .findFirst()
            .orElseThrow();
    }

    public boolean allEstimatorsHaveVoted() {
        List<User> estimators = users.stream()
            .filter(User::isEstimator)
            .toList();
        if (estimators.isEmpty()) {
            return false;
        }
        return estimators.stream()
            .allMatch(user -> user.estimate().isPresent());
    }

    /**
     * The time between the first and the last vote. Empty when someone hasn't voted.
     */
    public Optional<Duration> votingTime() {
        if (!allEstimatorsHaveVoted()) {
            return Optional.empty();
        }
        var votedAt = users.stream()
            .filter(User::isEstimator)
            .map(User::votedAt)
            .toList();
        // Votes from before the time was saved have none
        if (!votedAt.stream().allMatch(Optional::isPresent)) {
            return Optional.empty();
        }
        var sorted = votedAt.stream()
            .flatMap(Optional::stream)
            .sorted()
            .toList();
        return Optional.of(Duration.between(sorted.getFirst(), sorted.getLast()));
    }

    public boolean isTimerExpired(Instant now) {
        return timerExpiresAt != null && !now.isBefore(timerExpiresAt);
    }

    public boolean hasTabletop(String tabletop) {
        return Objects.equals(this.tabletop, tabletop);
    }

    public boolean hasAutoJoinRole(UserRole role) {
        return Objects.equals(this.autoJoinRole, role);
    }
}