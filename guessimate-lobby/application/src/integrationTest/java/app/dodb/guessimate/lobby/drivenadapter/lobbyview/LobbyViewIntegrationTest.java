package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.LobbyInfo;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.api.query.FindActiveLobbiesQuery;
import app.dodb.guessimate.lobby.api.query.FindLobbyInfoForUserQuery;
import app.dodb.guessimate.lobby.domain.SessionId;
import app.dodb.guessimate.lobby.domain.UserId;
import app.dodb.guessimate.lobby.port.LobbyQueryRepository;
import app.dodb.guessimate.lobby.port.LobbyRepository;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LIKED_IT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_WATCHES;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CLASSIC;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.KOI;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.LOBBY_CREATED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.NEW_LOBBY;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.RANDOM_GAVE_OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_CANCELLED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ROUND_STARTED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.anna;
import static app.dodb.guessimate.lobby.api.event.Emoji.THUMBS_UP;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.LOBBY_VIEW;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;
import static java.util.Objects.requireNonNull;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

@IntegrationTest
@Import(LobbyViewIntegrationTest.TestConfig.class)
class LobbyViewIntegrationTest {

    private static final RoundTimer TIMER = new RoundTimer.Running(NOON.plusSeconds(30));
    private static final UserInfo ANNA_WITHOUT_A_SEAT = new UserInfo(ANNA.userId(), "Anna", CLASSIC, new Seat.Undecided(), new Reaction.None(), true);
    private static final UserInfo BEN_WITHOUT_A_SEAT = new UserInfo(BEN.userId(), "Ben", CLASSIC, new Seat.Undecided(), new Reaction.None(), false);

    @Inject
    private EventPublisher eventPublisher;
    @Inject
    private EntityManager entityManager;
    @Inject
    private LobbyQueryRepository lobbies;
    @Inject
    private LobbyRepository lobbyRepository;
    @Inject
    private JdbcTemplate database;

    static class TestConfig {

        @Bean
        ProcessingGroupsConfigurer lobbyDrivenAdapterProcessingGroups() {
            return spec -> spec
                .processingGroup(LOBBY_VIEW).sync()
                .anyProcessingGroup().disabled();
        }
    }

    @Test
    void publish_lobbyCreatedEvent_addsAnEmptyLobby() {
        publish(LOBBY_CREATED);

        assertThat(lobby()).isEqualTo(new LobbyInfo(SESSION, NEW_LOBBY, Round.fresh(), List.of()));
    }

    @Test
    void publish_keepAliveEvent_changesNothing() {
        publish(LOBBY_CREATED, ANNA_JOINED, new KeepAliveEvent(SESSION));

        assertThat(lobby()).isEqualTo(new LobbyInfo(SESSION, NEW_LOBBY, Round.fresh(), List.of(ANNA_WITHOUT_A_SEAT)));
    }

    @ParameterizedTest
    @MethodSource
    void publish_eventAboutTheSettings_changesThatSetting(LobbyEvent event, LobbyConfiguration expected) {
        publish(LOBBY_CREATED, event);

        assertThat(lobby().configuration()).isEqualTo(expected);
    }

    static Stream<Arguments> publish_eventAboutTheSettings_changesThatSetting() {
        return Stream.of(
            arguments(new DeckSetEvent(SESSION, T_SHIRT), NEW_LOBBY.withDeck(T_SHIRT)),
            arguments(new TabletopSetEvent(SESSION, OAK), NEW_LOBBY.withTabletop(new TabletopChoice.One(OAK))),
            arguments(RANDOM_GAVE_OAK, NEW_LOBBY.withTabletop(new TabletopChoice.Random(OAK))),
            arguments(new AutoJoinUpdatedEvent(SESSION, AutoJoin.OBSERVER), NEW_LOBBY.withAutoJoin(AutoJoin.OBSERVER)),
            arguments(new TimerDurationSetEvent(SESSION, THIRTY_SECONDS), NEW_LOBBY.withTimerDuration(THIRTY_SECONDS)),
            arguments(new AutoRevealDisabledEvent(SESSION), NEW_LOBBY.withAutoReveal(false)),
            arguments(new ReactionsDisabledEvent(SESSION), NEW_LOBBY.withReactionsEnabled(false)),
            arguments(new TrickThrowsDisabledEvent(SESSION), NEW_LOBBY.withTrickThrows(false))
        );
    }

    @ParameterizedTest
    @MethodSource
    void publish_eventThatTurnsASettingOnAgain_changesItBack(LobbyEvent off, LobbyEvent on) {
        publish(LOBBY_CREATED, off, on);

        assertThat(lobby().configuration()).isEqualTo(NEW_LOBBY);
    }

    static Stream<Arguments> publish_eventThatTurnsASettingOnAgain_changesItBack() {
        return Stream.of(
            arguments(new AutoRevealDisabledEvent(SESSION), new AutoRevealEnabledEvent(SESSION)),
            arguments(new ReactionsDisabledEvent(SESSION), new ReactionsEnabledEvent(SESSION)),
            arguments(new TrickThrowsDisabledEvent(SESSION), new TrickThrowsEnabledEvent(SESSION))
        );
    }

    @Test
    void publish_userConnectedEvent_addsThemWithoutASeat() {
        publish(LOBBY_CREATED, ANNA_JOINED, BEN_JOINED);

        assertThat(lobby().users()).containsExactly(ANNA_WITHOUT_A_SEAT, BEN_WITHOUT_A_SEAT);
    }

    @Test
    void publish_userDisconnectedEvent_takesThemAway() {
        publish(LOBBY_CREATED, ANNA_JOINED, BEN_JOINED, ANNA_LEFT);

        assertThat(lobby().users()).containsExactly(BEN_WITHOUT_A_SEAT);
    }

    @ParameterizedTest
    @MethodSource
    void publish_eventAboutAPerson_changesOnlyThatPerson(List<LobbyEvent> events, UserInfo expected) {
        publish(LOBBY_CREATED, ANNA_JOINED, BEN_JOINED);
        publish(events.toArray(LobbyEvent[]::new));

        assertThat(lobby().users()).containsExactly(expected, BEN_WITHOUT_A_SEAT);
    }

    static Stream<Arguments> publish_eventAboutAPerson_changesOnlyThatPerson() {
        var playing = new Seat.Playing(new Vote.NotVoted());
        return Stream.of(
            arguments(List.of(new UsernameSetEvent(SESSION, ANNA.userId(), "Annabel")), new UserInfo(ANNA.userId(), "Annabel", CLASSIC, new Seat.Undecided(), new Reaction.None(), true)),
            arguments(List.of(new CardBackSetEvent(SESSION, ANNA.userId(), KOI)), new UserInfo(ANNA.userId(), "Anna", KOI, new Seat.Undecided(), new Reaction.None(), true)),
            arguments(List.of(ANNA_WATCHES), annaWith(new Seat.Watching(), new Reaction.None())),
            arguments(List.of(ANNA_PLAYS), annaWith(playing, new Reaction.None())),
            arguments(List.of(ANNA_PLAYS, ANNA_VOTED_FIVE), annaWith(new Seat.Playing(new Vote.Voted(FIVE, NOON)), new Reaction.None())),
            arguments(List.of(ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_TOOK_THE_CARD_BACK), annaWith(playing, new Reaction.None())),
            arguments(List.of(ANNA_LIKED_IT), annaWith(new Seat.Undecided(), new Reaction.Given(THUMBS_UP))),
            arguments(List.of(ANNA_LIKED_IT, new ReactionClearedEvent(SESSION, ANNA.userId())), ANNA_WITHOUT_A_SEAT)
        );
    }

    @ParameterizedTest
    @MethodSource
    void publish_eventAboutTheRound_changesTheRound(List<LobbyEvent> events, Round expected) {
        publish(LOBBY_CREATED);
        publish(events.toArray(LobbyEvent[]::new));

        assertThat(lobby().round()).isEqualTo(expected);
    }

    static Stream<Arguments> publish_eventAboutTheRound_changesTheRound() {
        var countdown = new Countdown.Running(NOON.plusSeconds(1));
        return Stream.of(
            arguments(List.of(new EstimationStartedEvent(SESSION, TIMER)), new Round.Voting(TIMER, new Countdown.NotStarted())),
            arguments(List.of(REVEAL_SCHEDULED), new Round.Voting(new RoundTimer.Off(), countdown)),
            arguments(List.of(REVEAL_SCHEDULED, REVEAL_CANCELLED), Round.fresh()),
            arguments(List.of(REVEAL_SCHEDULED, new RoundTimerSetEvent(SESSION, TIMER)), new Round.Voting(TIMER, countdown)),
            arguments(List.of(REVEAL_SCHEDULED, ROUND_STARTED), Round.fresh()),
            arguments(List.of(ANNA_REVEALED_FIVE), new Round.Revealed(ROUND_1, FIBONACCI, List.of(anna(new Vote.Voted(FIVE, NOON))))),
            arguments(List.of(ANNA_JOINED, ANNA_REVEALED_FIVE, ANNA_LEFT), new Round.Revealed(ROUND_1, FIBONACCI, List.of(anna(new Vote.Voted(FIVE, NOON))))),
            arguments(List.of(ANNA_REVEALED_FIVE, ROUND_STARTED), Round.fresh())
        );
    }

    @Test
    void publish_estimationCompletedEvent_takesTheCardsOffTheTable() {
        publish(LOBBY_CREATED, ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE);

        assertThat(lobby().users()).containsExactly(annaWith(new Seat.Playing(new Vote.NotVoted()), new Reaction.None()));
    }

    @Test
    void find_activeLobbies_leavesOutTheEmptyOnes() {
        publish(LOBBY_CREATED, ANNA_JOINED, new LobbyCreatedEvent("empty", NEW_LOBBY));

        assertThat(lobbies.find(new FindActiveLobbiesQuery())).containsExactly(SESSION);
    }

    @ParameterizedTest
    @MethodSource
    void findBySessionId_lobbyDuringAndAfterARound_restoresIt(List<LobbyEvent> events) {
        publish(LOBBY_CREATED, ANNA_JOINED, ANNA_PLAYS, BEN_JOINED);
        publish(events.toArray(LobbyEvent[]::new));

        var restored = lobbyRepository.findBySessionId(new SessionId(SESSION)).orElseThrow().snapshotFor(new UserId(ANNA.userId()));

        assertThat(new LobbyInfo(restored.sessionId(), restored.configuration(), restored.round(), restored.users())).isEqualTo(lobby());
    }

    static Stream<List<LobbyEvent>> findBySessionId_lobbyDuringAndAfterARound_restoresIt() {
        return Stream.of(
            List.of(new EstimationStartedEvent(SESSION, TIMER), ANNA_VOTED_FIVE, REVEAL_SCHEDULED),
            List.of(ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE, ANNA_LIKED_IT)
        );
    }

    @Test
    void findBySessionId_savedBeforeThereWasARandomTable_keepsItsTable() {
        database.update("INSERT INTO lobby_view (session_id, data) VALUES (?, ?)", SESSION, """
            {
              "configuration": {
                "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                "tabletop": "oak",
                "autoReveal": false,
                "autoJoin": "OBSERVER",
                "timerDuration": "THIRTY_SECONDS",
                "reactionsEnabled": false,
                "trickThrows": false
              },
              "round": {"type": "VOTING", "timer": {"type": "OFF"}, "countdown": {"type": "NOT_STARTED"}},
              "users": [{"userId": "anna", "username": "Anna", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}}]
            }""");

        new ResourceDatabasePopulator(new ClassPathResource("db/changelog/03-keep-the-choice-of-table.sql"))
            .execute(requireNonNull(database.getDataSource()));

        assertThat(lobby()).isEqualTo(new LobbyInfo(
            SESSION,
            new LobbyConfiguration(FIBONACCI, new TabletopChoice.One(OAK), false, AutoJoin.OBSERVER, THIRTY_SECONDS, false, false),
            Round.fresh(),
            List.of(ANNA_WITHOUT_A_SEAT)));
        assertThat(lobbyRepository.findBySessionId(new SessionId(SESSION))).isPresent();
    }

    @Test
    void find_unknownLobby_isEmpty() {
        assertThat(lobbies.find(new FindLobbyInfoForUserQuery("unknown", ANNA.userId()))).isEmpty();
        assertThat(lobbyRepository.findBySessionId(new SessionId("unknown"))).isEmpty();
    }

    private void publish(LobbyEvent... events) {
        Stream.of(events).forEach(eventPublisher::publish);
        entityManager.flush();
        entityManager.clear();
    }

    private LobbyInfo lobby() {
        return lobbies.find(new FindLobbyInfoForUserQuery(SESSION, ANNA.userId())).orElseThrow();
    }

    private static UserInfo annaWith(Seat seat, Reaction reaction) {
        return new UserInfo(ANNA.userId(), "Anna", CLASSIC, seat, reaction, true);
    }
}
