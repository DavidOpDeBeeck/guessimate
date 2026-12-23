package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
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
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.event.bus.EventBus;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aPlayer;
import static app.dodb.guessimate.lobby.api.event.Emoji.THUMBS_UP;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

@IntegrationTest
class LobbyViewEventHandlerIntegrationTest {

    private static final Instant NOW = Instant.parse("2026-12-22T10:00:00Z");
    private static final LobbyData A_NEW_LOBBY = new LobbyData(aLobbyConfiguration(), Round.fresh(), List.of());

    private static final LobbyEvent CONNECTED = new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE);
    private static final LobbyEvent ANOTHER_CONNECTED = new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE);

    @Inject
    EventBus eventBus;
    @Inject
    EntityManager entityManager;

    @Test
    void lobbyCreated() {
        assertThat(lobbyAfter()).isEqualTo(A_NEW_LOBBY);
    }

    @Test
    void keepAlive_changesNothing() {
        assertThat(lobbyAfter(new KeepAliveEvent(SESSION_ID_VALUE))).isEqualTo(A_NEW_LOBBY);
    }

    @ParameterizedTest
    @MethodSource
    void configurationChanged(LobbyEvent event, LobbyConfiguration expected) {
        assertThat(lobbyAfter(event).configuration()).isEqualTo(expected);
    }

    static Stream<Arguments> configurationChanged() {
        var anotherDeck = new DeckTO("new-deck", List.of("S", "M", "L"));
        var before = aLobbyConfiguration();
        return Stream.of(
            arguments(new DeckSetEvent(SESSION_ID_VALUE, anotherDeck), before.withDeck(anotherDeck)),
            arguments(new TabletopSetEvent(SESSION_ID_VALUE, ANOTHER_TABLETOP_VALUE), before.withTabletop(ANOTHER_TABLETOP_VALUE)),
            arguments(new AutoJoinUpdatedEvent(SESSION_ID_VALUE, AutoJoin.OBSERVER), before.withAutoJoin(AutoJoin.OBSERVER)),
            arguments(new TimerDurationSetEvent(SESSION_ID_VALUE, THIRTY_SECONDS), before.withTimerDuration(THIRTY_SECONDS)),
            arguments(new AutoRevealDisabledEvent(SESSION_ID_VALUE), before.withAutoReveal(false)),
            arguments(new ReactionsDisabledEvent(SESSION_ID_VALUE), before.withReactionsEnabled(false)),
            arguments(new TrickThrowsDisabledEvent(SESSION_ID_VALUE), before.withTrickThrows(false))
        );
    }

    @Test
    void configurationTurnedOnAgain() {
        var actual = lobbyAfter(
            new AutoRevealDisabledEvent(SESSION_ID_VALUE),
            new ReactionsDisabledEvent(SESSION_ID_VALUE),
            new TrickThrowsDisabledEvent(SESSION_ID_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new ReactionsEnabledEvent(SESSION_ID_VALUE),
            new TrickThrowsEnabledEvent(SESSION_ID_VALUE)
        );

        assertThat(actual.configuration()).isEqualTo(aLobbyConfiguration());
    }

    @Test
    void estimationStarted_withTimer() {
        var timer = new RoundTimer.Running(NOW.plusSeconds(30));

        var actual = lobbyAfter(new EstimationStartedEvent(SESSION_ID_VALUE, timer));

        assertThat(actual.round()).isEqualTo(new Round.Voting(timer, new Countdown.NotStarted()));
    }

    @Test
    void roundTimerSet_keepsTheCountdown() {
        var timer = new RoundTimer.Running(NOW.plusSeconds(30));

        var actual = lobbyAfter(new RevealScheduledEvent(SESSION_ID_VALUE, NOW), new RoundTimerSetEvent(SESSION_ID_VALUE, timer));

        assertThat(actual.round()).isEqualTo(new Round.Voting(timer, new Countdown.Running(NOW)));
    }

    @Test
    void estimationStarted_endsTheCountdown() {
        var actual = lobbyAfter(new RevealScheduledEvent(SESSION_ID_VALUE, NOW), new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));

        assertThat(actual.round()).isEqualTo(Round.fresh());
    }

    @Test
    void revealScheduled() {
        var actual = lobbyAfter(new RevealScheduledEvent(SESSION_ID_VALUE, NOW));

        assertThat(actual.round()).isEqualTo(new Round.Voting(new RoundTimer.Off(), new Countdown.Running(NOW)));
    }

    @Test
    void revealCancelled() {
        var actual = lobbyAfter(
            new RevealScheduledEvent(SESSION_ID_VALUE, NOW),
            new RevealCancelledEvent(SESSION_ID_VALUE)
        );

        assertThat(actual.round()).isEqualTo(Round.fresh());
    }

    @Test
    void estimationCompleted() {
        var players = List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, NOW)));

        var actual = lobbyAfter(
            CONNECTED,
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, NOW),
            new RevealScheduledEvent(SESSION_ID_VALUE, NOW),
            new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, players)
        );

        assertThat(actual.round()).isEqualTo(new Round.Revealed(ESTIMATION_ID_VALUE, aDeckTO(), players));
        assertThat(actual.users()).extracting(UserData::seat).containsExactly(new Seat.Playing(new Vote.NotVoted()));
    }

    @Test
    void estimationStarted_afterCompleting() {
        var actual = lobbyAfter(
            new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of()),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off())
        );

        assertThat(actual.round()).isEqualTo(Round.fresh());
    }

    @Test
    void userConnected() {
        assertThat(lobbyAfter(CONNECTED).users())
            .containsExactly(new UserData(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Undecided(), new Reaction.None()));
    }

    @Test
    void userDisconnected() {
        assertThat(lobbyAfter(CONNECTED, new UserDisconnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE)).users()).isEmpty();
    }

    @ParameterizedTest
    @MethodSource
    void userChanged(List<LobbyEvent> events, UserData expected) {
        var all = Stream.concat(Stream.of(CONNECTED, ANOTHER_CONNECTED), events.stream()).toArray(LobbyEvent[]::new);

        assertThat(lobbyAfter(all).users())
            .containsExactly(expected, new UserData(ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE));
    }

    static Stream<Arguments> userChanged() {
        var before = new UserData(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE);
        var plays = new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR);
        var votes = new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, NOW);
        var reacts = new ReactionSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, THUMBS_UP);
        return Stream.of(
            arguments(List.of(new UsernameSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, "renamed")), before.withUsername("renamed")),
            arguments(List.of(new CardBackSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ANOTHER_CARD_BACK_VALUE)), before.withCardBack(ANOTHER_CARD_BACK_VALUE)),
            arguments(List.of(new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, OBSERVER)), before.withSeat(new Seat.Watching())),
            arguments(List.of(plays), before.withSeat(new Seat.Playing(new Vote.NotVoted()))),
            arguments(List.of(plays, votes), before.withSeat(new Seat.Playing(new Vote.Voted(ESTIMATE_VALUE, NOW)))),
            arguments(List.of(plays, votes, new EstimateClearedEvent(SESSION_ID_VALUE, USER_ID_VALUE)), before.withSeat(new Seat.Playing(new Vote.NotVoted()))),
            arguments(List.of(reacts), before.withReaction(new Reaction.Given(THUMBS_UP))),
            arguments(List.of(reacts, new ReactionClearedEvent(SESSION_ID_VALUE, USER_ID_VALUE)), before)
        );
    }

    private LobbyData lobbyAfter(LobbyEvent... events) {
        eventBus.publish(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        Stream.of(events).forEach(eventBus::publish);
        entityManager.flush();
        entityManager.clear();
        return entityManager.find(LobbyView.class, SESSION_ID_VALUE).getData();
    }
}
