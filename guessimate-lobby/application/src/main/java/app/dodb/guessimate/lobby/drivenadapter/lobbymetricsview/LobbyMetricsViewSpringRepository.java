package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyMetricsViewJpaRepository.Totals;
import app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyMetricsViewJpaRepository.WeekCount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface LobbyMetricsViewSpringRepository extends JpaRepository<LobbyMetricsView, String> {

    /**
     * A lobby has no status until its first estimation ends or is started again, and is choosing until then.
     */
    @Query("""
        SELECT new app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyMetricsViewJpaRepository$Totals(
            COUNT(CASE WHEN m.connectedUserCount > 0 THEN 1 END),
            COALESCE(SUM(m.connectedUserCount), 0L),
            COALESCE(SUM(m.estimationsCompleted), 0L),
            COUNT(CASE WHEN m.connectedUserCount > 0 AND (m.status IS NULL OR m.status = 'ESTIMATING') THEN 1 END)
        ) FROM LobbyMetricsView m
        """)
    Totals findTotals();

    /**
     * In seconds, as created_at is in UTC without saying so, and the database would take it for the server's own time.
     */
    @Query(value = """
        SELECT CAST(FLOOR(GREATEST(:now - EXTRACT(EPOCH FROM created_at), 0) / 604800) AS INT) AS "weeksAgo", COUNT(*) AS "lobbies"
        FROM lobby_metrics_view
        WHERE estimations_completed > 0 AND EXTRACT(EPOCH FROM created_at) > :now - :weeks * 604800
        GROUP BY 1
        """, nativeQuery = true)
    List<WeekCount> countNewLobbiesByWeeksAgo(@Param("now") double now, @Param("weeks") int weeks);

    @Query("SELECT COUNT(m) FROM LobbyMetricsView m WHERE m.connectedUserCount > 0")
    long countActiveLobbies();

    @Query("SELECT COALESCE(SUM(m.connectedUserCount), 0) FROM LobbyMetricsView m")
    long countTotalConnectedUsers();

    @Query("SELECT COUNT(m) FROM LobbyMetricsView m WHERE m.status = 'ESTIMATING'")
    long countActiveEstimations();

    @Query("SELECT COUNT(m) FROM LobbyMetricsView m WHERE m.connectedUserCount = 0")
    long countAbandonedLobbies();

    @Query("SELECT COUNT(m) FROM LobbyMetricsView m WHERE m.lastActivity < :threshold")
    long countIdleLobbies(@Param("threshold") Instant threshold);

    @Query("SELECT COALESCE(SUM(m.estimationsCompleted), 0) FROM LobbyMetricsView m")
    long sumEstimationsCompleted();
}
