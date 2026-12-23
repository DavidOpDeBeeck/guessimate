package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;

import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATION_COMPLETED;
import static java.util.Objects.requireNonNull;

@Entity
@Table(name = "lobby_metrics_view")
public class LobbyMetricsView implements Serializable {

    @Id
    @Column(name = "session_id", nullable = false)
    private String sessionId;

    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "connected_user_count")
    private int connectedUserCount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private LobbyStatus status;

    @Column(name = "last_activity")
    private Instant lastActivity;

    @Column(name = "estimations_completed")
    private int estimationsCompleted;

    public LobbyMetricsView() {
    }

    public LobbyMetricsView(String sessionId, Instant createdAt) {
        this.sessionId = requireNonNull(sessionId);
        this.createdAt = requireNonNull(createdAt);
        this.lastActivity = requireNonNull(createdAt);
        this.connectedUserCount = 0;
        this.status = ESTIMATING;
        this.estimationsCompleted = 0;
    }

    void apply(UserConnectedEvent event, Instant timestamp) {
        connectedUserCount++;
        lastActivity = requireNonNull(timestamp);
    }

    void apply(UserDisconnectedEvent event, Instant timestamp) {
        connectedUserCount--;
        lastActivity = requireNonNull(timestamp);
    }

    void apply(EstimationStartedEvent event, Instant timestamp) {
        status = ESTIMATING;
        lastActivity = requireNonNull(timestamp);
    }

    void apply(EstimationCompletedEvent event, Instant timestamp) {
        status = ESTIMATION_COMPLETED;
        estimationsCompleted++;
        lastActivity = requireNonNull(timestamp);
    }

    void updateLastActivity(Instant timestamp) {
        this.lastActivity = requireNonNull(timestamp);
    }
}
