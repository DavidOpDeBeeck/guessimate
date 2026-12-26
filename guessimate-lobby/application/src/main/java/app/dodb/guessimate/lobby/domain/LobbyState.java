package app.dodb.guessimate.lobby.domain;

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
import app.dodb.guessimate.lobby.api.event.Player;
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
import app.dodb.guessimate.session.api.Turnout;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

import static java.util.Objects.requireNonNull;

public class LobbyState {

    private final SessionId sessionId;
    private LobbyConfiguration configuration;
    private Round round;
    private final List<User> users;

    public LobbyState(SessionId sessionId, LobbyConfiguration configuration, Round round, List<User> users) {
        this.sessionId = requireNonNull(sessionId);
        this.configuration = requireNonNull(configuration);
        this.round = requireNonNull(round);
        this.users = new ArrayList<>(users);
    }

    public void apply(LobbyEvent event) {
        switch (event) {
            case LobbyCreatedEvent e -> configuration = e.configuration();
            case KeepAliveEvent _ -> {
            }

            case DeckSetEvent e -> configuration = configuration.withDeck(e.deck());
            case TabletopSetEvent e -> configuration = configuration.withTabletop(new TabletopChoice.One(e.tabletop()));
            case RandomTabletopSetEvent e -> configuration = configuration.withTabletop(new TabletopChoice.Random(e.tabletop()));
            case AutoJoinUpdatedEvent e -> configuration = configuration.withAutoJoin(e.autoJoin());
            case AutoRevealEnabledEvent _ -> configuration = configuration.withAutoReveal(true);
            case AutoRevealDisabledEvent _ -> configuration = configuration.withAutoReveal(false);
            case TimerDurationSetEvent e -> configuration = configuration.withTimerDuration(e.timerDuration());
            case ReactionsEnabledEvent _ -> configuration = configuration.withReactionsEnabled(true);
            case ReactionsDisabledEvent _ -> configuration = configuration.withReactionsEnabled(false);
            case TrickThrowsEnabledEvent _ -> configuration = configuration.withTrickThrows(true);
            case TrickThrowsDisabledEvent _ -> configuration = configuration.withTrickThrows(false);

            case EstimationStartedEvent e -> round = Round.start(e.timer());
            case RoundTimerSetEvent e -> round = round.withTimer(e.timer());
            case RevealScheduledEvent e -> round = round.withCountdown(new Countdown.Running(e.revealAt()));
            case RevealCancelledEvent _ -> round = round.withCountdown(new Countdown.NotStarted());
            case EstimationCompletedEvent e -> {
                round = new Round.Revealed(e.estimationId(), configuration.deck(), e.players());
                users.replaceAll(user -> user.withSeat(user.seat().withoutVote()));
            }

            case UserConnectedEvent e -> users.add(new User(new UserId(e.userId()), new Username(e.username()), e.cardBack()));
            case UserDisconnectedEvent e -> users.remove(findUserBy(new UserId(e.userId())));
            case UsernameSetEvent e -> update(e.userId(), user -> user.withUsername(new Username(e.username())));
            case CardBackSetEvent e -> update(e.userId(), user -> user.withCardBack(e.cardBack()));
            case UserRoleSetEvent e -> update(e.userId(), user -> user.withSeat(Seat.of(e.role())));
            case EstimateSetEvent e -> update(e.userId(), user -> user.withSeat(user.seat().withVote(new Vote.Voted(e.estimate(), e.votedAt()))));
            case EstimateClearedEvent e -> update(e.userId(), user -> user.withSeat(user.seat().withoutVote()));
            case ReactionSetEvent e -> update(e.userId(), user -> user.withReaction(new Reaction.Given(e.emoji())));
            case ReactionClearedEvent e -> update(e.userId(), user -> user.withReaction(new Reaction.None()));
        }
    }

    private void update(String userId, UnaryOperator<User> change) {
        var user = findUserBy(new UserId(userId));
        users.set(users.indexOf(user), change.apply(user));
    }

    public SessionId getSessionId() {
        return sessionId;
    }

    public LobbyConfiguration getConfiguration() {
        return configuration;
    }

    public Round getRound() {
        return round;
    }

    public List<User> getUsers() {
        return List.copyOf(users);
    }

    public List<UserId> getUserIds() {
        return users.stream()
            .map(User::userId)
            .toList();
    }

    public User findUserBy(UserId userId) {
        return users.stream()
            .filter(user -> user.userId().equals(userId))
            .findFirst()
            .orElseThrow();
    }

    public List<Vote.Voted> votes() {
        return players().stream()
            .flatMap(player -> player.vote() instanceof Vote.Voted voted ? Stream.of(voted) : Stream.empty())
            .toList();
    }

    public boolean everyoneVoted() {
        return !players().isEmpty() && votes().size() == players().size();
    }

    public Turnout turnout() {
        if (!everyoneVoted()) {
            return new Turnout.NotEveryone();
        }
        var votedAt = votes().stream()
            .map(Vote.Voted::votedAt)
            .sorted()
            .toList();
        return new Turnout.Everyone(Duration.between(votedAt.getFirst(), votedAt.getLast()));
    }

    public List<Player> players() {
        return users.stream()
            .flatMap(user -> user.seat() instanceof Seat.Playing(var vote) ? Stream.of(playerOf(user, vote)) : Stream.empty())
            .toList();
    }

    private static Player playerOf(User user, Vote vote) {
        return new Player(user.userId().value(), user.username().value(), user.cardBack(), vote);
    }
}
