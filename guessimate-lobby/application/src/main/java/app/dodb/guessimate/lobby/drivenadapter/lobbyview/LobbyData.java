package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.RandomTabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;

import java.util.List;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

import static java.util.Objects.requireNonNull;

public record LobbyData(LobbyConfiguration configuration, Round round, List<UserData> users) {

    public LobbyData {
        requireNonNull(configuration);
        requireNonNull(round);
        users = List.copyOf(users);
    }

    LobbyData apply(LobbyEvent event) {
        return switch (event) {
            case LobbyCreatedEvent e -> with(e.configuration());
            case KeepAliveEvent _ -> this;

            case DeckSetEvent e -> with(configuration.withDeck(e.deck()));
            case TabletopSetEvent e -> with(configuration.withTabletop(new TabletopChoice.One(e.tabletop())));
            case RandomTabletopSetEvent e -> with(configuration.withTabletop(new TabletopChoice.Random(e.tabletop())));
            case AutoJoinUpdatedEvent e -> with(configuration.withAutoJoin(e.autoJoin()));
            case AutoRevealEnabledEvent _ -> with(configuration.withAutoReveal(true));
            case AutoRevealDisabledEvent _ -> with(configuration.withAutoReveal(false));
            case TimerDurationSetEvent e -> with(configuration.withTimerDuration(e.timerDuration()));
            case ReactionsEnabledEvent _ -> with(configuration.withReactionsEnabled(true));
            case ReactionsDisabledEvent _ -> with(configuration.withReactionsEnabled(false));
            case TrickThrowsEnabledEvent _ -> with(configuration.withTrickThrows(true));
            case TrickThrowsDisabledEvent _ -> with(configuration.withTrickThrows(false));

            case EstimationStartedEvent e -> with(Round.start(e.timer()));
            case RoundTimerSetEvent e -> with(round.withTimer(e.timer()));
            case RevealScheduledEvent e -> with(round.withCountdown(new Countdown.Running(e.revealAt())));
            case RevealCancelledEvent _ -> with(round.withCountdown(new Countdown.NotStarted()));
            case EstimationCompletedEvent e -> with(new Round.Revealed(e.estimationId(), configuration.deck(), e.players()))
                .with(users.stream().map(user -> user.withSeat(user.seat().withoutVote())));

            case UserConnectedEvent e -> with(Stream.concat(users.stream(), Stream.of(new UserData(e.userId(), e.username(), e.cardBack()))));
            case UserDisconnectedEvent e -> with(users.stream().filter(user -> !user.userId().equals(e.userId())));
            case UsernameSetEvent e -> with(e.userId(), user -> user.withUsername(e.username()));
            case CardBackSetEvent e -> with(e.userId(), user -> user.withCardBack(e.cardBack()));
            case UserRoleSetEvent e -> with(e.userId(), user -> user.withSeat(Seat.of(e.role())));
            case EstimateSetEvent e -> with(e.userId(), user -> user.withSeat(user.seat().withVote(new Vote.Voted(e.estimate(), e.votedAt()))));
            case EstimateClearedEvent e -> with(e.userId(), user -> user.withSeat(user.seat().withoutVote()));
            case ReactionSetEvent e -> with(e.userId(), user -> user.withReaction(new Reaction.Given(e.emoji())));
            case ReactionClearedEvent e -> with(e.userId(), user -> user.withReaction(new Reaction.None()));
        };
    }

    private LobbyData with(LobbyConfiguration configuration) {
        return new LobbyData(configuration, round, users);
    }

    private LobbyData with(Round round) {
        return new LobbyData(configuration, round, users);
    }

    private LobbyData with(Stream<UserData> users) {
        return new LobbyData(configuration, round, users.toList());
    }

    private LobbyData with(String userId, UnaryOperator<UserData> change) {
        return with(users.stream().map(user -> user.userId().equals(userId) ? change.apply(user) : user));
    }
}
