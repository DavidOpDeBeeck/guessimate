package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.LobbyMetricsTO;
import app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus;
import app.dodb.guessimate.lobby.api.query.FindLobbyMetricsQuery;
import app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyMetricsView;
import app.dodb.smd.api.query.bus.QueryBus;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATION_COMPLETED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ANOTHER_SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class FindLobbyMetricsQueryIntegrationTest {

    @Inject
    QueryBus queryBus;
    @Inject
    EntityManager entityManager;

    @Test
    void whenNoLobbiesExist_returnsZeros() {
        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual).isEqualTo(new LobbyMetricsTO(0, 0, 0, 0, List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L)));
    }

    @Test
    void whenLobbiesExist_returnsAggregatedMetrics() {
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(SESSION_ID_VALUE)
            .createdAt(Instant.now())
            .connectedUserCount(2)
            .estimationsCompleted(5)
            .build());
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(ANOTHER_SESSION_ID_VALUE)
            .createdAt(Instant.now())
            .connectedUserCount(3)
            .estimationsCompleted(3)
            .build());

        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual).isEqualTo(new LobbyMetricsTO(2, 5, 8, 2, List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L, 2L)));
    }

    @Test
    void whenLobbyHasNoConnectedUsers_notCountedAsActive() {
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(SESSION_ID_VALUE)
            .createdAt(Instant.now())
            .connectedUserCount(2)
            .build());
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(ANOTHER_SESSION_ID_VALUE)
            .createdAt(Instant.now())
            .connectedUserCount(0)
            .build());

        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual).isEqualTo(new LobbyMetricsTO(1, 2, 0, 1, List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L)));
    }

    @Test
    void choosingLobbies_areActiveWithoutRevealedCards() {
        persistLobby("choosing", 2, ESTIMATING);
        persistLobby("revealed", 2, ESTIMATION_COMPLETED);
        persistLobby("abandoned", 0, ESTIMATING);

        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual.activeLobbies()).isEqualTo(2);
        assertThat(actual.choosingLobbies()).isEqualTo(1);
    }

    @Test
    void newLobbiesPerWeek_countsEachStretchOfSevenDaysWithTheLastOneAtTheEnd() {
        persistPlayedLobby("just-now", Duration.ZERO);
        persistPlayedLobby("almost-a-week-ago", Duration.ofDays(7).minusMinutes(1));
        persistPlayedLobby("just-over-a-week-ago", Duration.ofDays(7).plusMinutes(1));
        persistPlayedLobby("almost-eight-weeks-ago", Duration.ofDays(56).minusMinutes(1));
        persistPlayedLobby("too-long-ago", Duration.ofDays(56).plusMinutes(1));

        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual.newLobbiesPerWeek()).containsExactly(1L, 0L, 0L, 0L, 0L, 0L, 1L, 2L);
    }

    @Test
    void newLobbiesPerWeek_whenNoEstimationWasCompleted_isNotCounted() {
        persistLobby(SESSION_ID_VALUE, 1, ESTIMATING);

        var actual = queryBus.send(new FindLobbyMetricsQuery());

        assertThat(actual.newLobbiesPerWeek()).containsOnly(0L);
    }

    private void persistLobby(String sessionId, int connectedUserCount, LobbyStatus status) {
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(sessionId)
            .createdAt(Instant.now())
            .connectedUserCount(connectedUserCount)
            .status(status)
            .build());
    }

    private void persistPlayedLobby(String sessionId, Duration ago) {
        entityManager.persist(new LobbyMetricsView.Builder()
            .sessionId(sessionId)
            .createdAt(Instant.now().minus(ago))
            .estimationsCompleted(1)
            .build());
    }
}
 
