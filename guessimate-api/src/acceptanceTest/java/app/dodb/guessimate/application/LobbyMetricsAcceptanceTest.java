package app.dodb.guessimate.application;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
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
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.lobby.api.query.FindLobbyInfoForUserQuery;
import app.dodb.guessimate.lobby.drivingadapter.activity.CheckLobbyActivityJob;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.query.QueryGateway;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.lobby.api.event.Emoji.HEART;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(
    classes = GuessimateApplication.class,
    webEnvironment = RANDOM_PORT
)
class LobbyMetricsAcceptanceTest {

    private static final Duration LONG_ENOUGH = Duration.ofSeconds(10);
    private static final Actor SOMEONE = new Actor.Person(USER_ID_VALUE);

    @Inject
    CommandGateway commandGateway;
    @Inject
    QueryGateway queryGateway;
    @Inject
    EventPublisher eventPublisher;
    @Inject
    JdbcTemplate jdbc;
    /**
     * Off, as it would send away everyone in these tests: they have no connection.
     */
    @MockitoBean
    CheckLobbyActivityJob checkLobbyActivityJob;

    /**
     * One that can't be written or read again would keep all that follow it from the metrics.
     */
    @Test
    void everyKindOfEventGetsThrough() {
        var lobby = "every-kind-of-event";
        var events = everyKindOfEvent(lobby);
        assertThat(events).extracting(Object::getClass).containsExactlyInAnyOrder(LobbyEvent.class.getPermittedSubclasses());

        events.forEach(event -> eventPublisher.publish(event, metadata -> metadata.withPrincipal(SOMEONE)));

        await().atMost(LONG_ENOUGH).untilAsserted(() -> assertThat(waitingFor(lobby)).isZero());
        assertThat(metricsOf(lobby)).containsEntry("connected_user_count", 0).containsEntry("estimations_completed", 1);
    }

    /**
     * The names put the lobbies in different lanes. Events in one lane wait for each other.
     */
    @Test
    void whenTheMetricsOfOneLobbyFail_everyoneStillComesIn_andIsCountedOnceAfterwards() {
        var failing = "failing-metrics";
        var working = "working-metrics";
        Stream.of(failing, working).forEach(lobby -> eventPublisher.publish(new LobbyCreatedEvent(lobby, aLobbyConfiguration())));
        await().atMost(LONG_ENOUGH).untilAsserted(() -> assertThat(waitingFor(failing) + waitingFor(working)).isZero());

        jdbc.execute("ALTER TABLE lobby_metrics_view ADD CONSTRAINT nobody_comes_in CHECK (session_id <> 'failing-metrics' OR connected_user_count = 0)");
        try {
            comeIn(failing, "first");
            comeIn(failing, "second");
            comeIn(working, "third");

            assertThat(queryGateway.send(new FindLobbyInfoForUserQuery(failing, "first")).orElseThrow().users()).hasSize(2);
            await().atMost(LONG_ENOUGH).untilAsserted(() -> assertThat(metricsOf(working)).containsEntry("connected_user_count", 1));
            await().atMost(LONG_ENOUGH).untilAsserted(() -> assertThat(attemptsFor(failing)).isGreaterThan(1));
            assertThat(waitingFor(failing)).isEqualTo(2);
            assertThat(metricsOf(failing)).containsEntry("connected_user_count", 0);
        } finally {
            jdbc.execute("ALTER TABLE lobby_metrics_view DROP CONSTRAINT nobody_comes_in");
        }

        await().atMost(LONG_ENOUGH).untilAsserted(() -> assertThat(waitingFor(failing)).isZero());
        assertThat(metricsOf(failing)).containsEntry("connected_user_count", 2);
    }

    private static List<LobbyEvent> everyKindOfEvent(String lobby) {
        return List.of(
            new LobbyCreatedEvent(lobby, aLobbyConfiguration()),
            new UserConnectedEvent(lobby, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(lobby, USER_ID_VALUE, ESTIMATOR),
            new UsernameSetEvent(lobby, USER_ID_VALUE, USERNAME_VALUE),
            new CardBackSetEvent(lobby, USER_ID_VALUE, CARD_BACK_VALUE),
            new DeckSetEvent(lobby, aDeckTO()),
            new TabletopSetEvent(lobby, TABLETOP_VALUE),
            new AutoRevealDisabledEvent(lobby),
            new AutoRevealEnabledEvent(lobby),
            new AutoJoinUpdatedEvent(lobby, AutoJoin.ESTIMATOR),
            new TimerDurationSetEvent(lobby, THIRTY_SECONDS),
            new TrickThrowsDisabledEvent(lobby),
            new TrickThrowsEnabledEvent(lobby),
            new ReactionsDisabledEvent(lobby),
            new ReactionsEnabledEvent(lobby),
            new KeepAliveEvent(lobby),
            new EstimationStartedEvent(lobby, new RoundTimer.Running(Instant.parse("2100-01-01T00:00:00Z"))),
            new EstimateSetEvent(lobby, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, Instant.now()),
            new RevealScheduledEvent(lobby, Instant.parse("2100-01-01T00:00:00Z")),
            new RevealCancelledEvent(lobby),
            new EstimateClearedEvent(lobby, USER_ID_VALUE),
            new EstimationCompletedEvent(lobby, "estimation", List.of(ESTIMATE_VALUE)),
            new ReactionSetEvent(lobby, USER_ID_VALUE, HEART),
            new ReactionClearedEvent(lobby, USER_ID_VALUE),
            new UserDisconnectedEvent(lobby, USER_ID_VALUE));
    }

    private void comeIn(String lobby, String userId) {
        commandGateway.send(new ConnectUserToLobbyCommand(lobby, Optional.of(userId), Optional.empty()), metadata -> metadata.withPrincipal(new Actor.Person(userId)));
    }

    private int waitingFor(String lobby) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM smd_dispatcher_queue WHERE subject_id = ?", Integer.class, lobby);
    }

    private int attemptsFor(String lobby) {
        return jdbc.queryForObject("SELECT COALESCE(MAX(attempts), 0) FROM smd_dispatcher_queue WHERE subject_id = ?", Integer.class, lobby);
    }

    private Map<String, Object> metricsOf(String lobby) {
        return jdbc.queryForMap("SELECT connected_user_count, estimations_completed FROM lobby_metrics_view WHERE session_id = ?", lobby);
    }
}
