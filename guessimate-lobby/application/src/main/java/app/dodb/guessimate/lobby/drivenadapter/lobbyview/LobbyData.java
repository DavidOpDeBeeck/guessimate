package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyStatus;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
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

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.api.event.LobbyStatus.ESTIMATION_COMPLETED;

public record LobbyData(
    DeckTO deck,
    String tabletop,
    boolean autoReveal,
    UserRole autoJoinRole,
    TimerDuration timerDuration,
    boolean reactionsEnabled,
    Boolean trickThrows,
    String previousEstimationId,
    Instant timerExpiresAt,
    Instant revealAt,
    LobbyStatus status,
    List<UserData> users
) {

    public LobbyData {
        trickThrows = trickThrows == null || trickThrows;
    }

    LobbyData apply(DeckSetEvent event) {
        return new LobbyData(event.deck(), tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(TabletopSetEvent event) {
        return new LobbyData(deck, event.tabletop(), autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(AutoRevealEnabledEvent event) {
        return new LobbyData(deck, tabletop, true, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(AutoRevealDisabledEvent event) {
        return new LobbyData(deck, tabletop, false, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(AutoJoinUpdatedEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, event.role(), timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(TimerDurationSetEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, event.timerDuration(),
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(ReactionsEnabledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            true, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(ReactionsDisabledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            false, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(TrickThrowsEnabledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, true, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(TrickThrowsDisabledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, false, previousEstimationId, timerExpiresAt, revealAt, status, users);
    }

    LobbyData apply(RevealScheduledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, event.revealAt(), status, users);
    }

    LobbyData apply(RevealCancelledEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, null, status, users);
    }

    LobbyData apply(EstimationStartedEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, expiresAt(event.timer()), revealAt, ESTIMATING, users);
    }

    LobbyData apply(EstimationCompletedEvent event) {
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, event.estimationId(), timerExpiresAt, null, ESTIMATION_COMPLETED, users);
    }

    LobbyData apply(UserConnectedEvent event) {
        var updated = new ArrayList<>(users);
        updated.add(new UserData(event.userId(), event.username(), event.cardBack()));
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(UserDisconnectedEvent event) {
        var updated = new ArrayList<>(users);
        updated.removeIf(u -> u.userId().equals(event.userId()));
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(UserRoleSetEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withRole(event.role()) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(UsernameSetEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withUsername(event.username()) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(CardBackSetEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withCardBack(event.cardBack()) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(EstimateSetEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withEstimate(event.estimate(), event.votedAt()) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(EstimateClearedEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withEstimate(null, null) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(ReactionSetEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withReaction(event.emoji()) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    LobbyData apply(ReactionClearedEvent event) {
        var updated = users.stream()
            .map(u -> u.userId().equals(event.userId()) ? u.withReaction(null) : u)
            .toList();
        return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, updated);
    }

    public Optional<String> getTabletop() {
        return Optional.ofNullable(tabletop);
    }

    public Optional<UserRole> getAutoJoinRole() {
        return Optional.ofNullable(autoJoinRole);
    }

    public Optional<String> getPreviousEstimationId() {
        return Optional.ofNullable(previousEstimationId);
    }

    public Optional<Instant> getRevealAt() {
        return Optional.ofNullable(revealAt);
    }

    public Optional<Instant> getTimerExpiresAt() {
        return Optional.ofNullable(timerExpiresAt);
    }

    private static Instant expiresAt(RoundTimer timer) {
        return switch (timer) {
            case RoundTimer.Off() -> null;
            case RoundTimer.Running(var expiresAt) -> expiresAt;
        };
    }

    // --- Builder for construction ---

    public static final class Builder {

        private DeckTO deck;
        private String tabletop;
        private Boolean autoReveal;
        private UserRole autoJoinRole;
        private TimerDuration timerDuration;
        private Boolean reactionsEnabled;
        private Boolean trickThrows;
        private String previousEstimationId;
        private Instant timerExpiresAt;
        private Instant revealAt;
        private LobbyStatus status;
        private List<UserData> users;

        public Builder deck(DeckTO deck) {
            this.deck = deck;
            return this;
        }

        public Builder tabletop(String tabletop) {
            this.tabletop = tabletop;
            return this;
        }

        public Builder autoReveal(Boolean autoReveal) {
            this.autoReveal = autoReveal;
            return this;
        }

        public Builder autoJoinRole(UserRole autoJoinRole) {
            this.autoJoinRole = autoJoinRole;
            return this;
        }

        public Builder timerDuration(TimerDuration timerDuration) {
            this.timerDuration = timerDuration;
            return this;
        }

        public Builder reactionsEnabled(Boolean reactionsEnabled) {
            this.reactionsEnabled = reactionsEnabled;
            return this;
        }

        public Builder trickThrows(Boolean trickThrows) {
            this.trickThrows = trickThrows;
            return this;
        }

        public Builder previousEstimationId(String previousEstimationId) {
            this.previousEstimationId = previousEstimationId;
            return this;
        }

        public Builder timerExpiresAt(Instant timerExpiresAt) {
            this.timerExpiresAt = timerExpiresAt;
            return this;
        }

        public Builder revealAt(Instant revealAt) {
            this.revealAt = revealAt;
            return this;
        }

        public Builder status(LobbyStatus status) {
            this.status = status;
            return this;
        }

        public Builder users(List<UserData> users) {
            this.users = users;
            return this;
        }

        public LobbyData build() {
            return new LobbyData(deck, tabletop, autoReveal, autoJoinRole, timerDuration,
            reactionsEnabled, trickThrows, previousEstimationId, timerExpiresAt, revealAt, status, users);
        }
    }
}
