package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;

import java.io.Serializable;

import static java.util.Objects.requireNonNull;
import static org.hibernate.type.SqlTypes.JSON;

@Entity
@Table(name = "lobby_view")
public class LobbyView implements Serializable {

    @Id
    @Column(name = "session_id", nullable = false)
    private String sessionId;

    @Column(name = "data")
    @JdbcTypeCode(JSON)
    private LobbyData data;

    public LobbyView() {
    }

    public LobbyView(String sessionId, LobbyData data) {
        this.sessionId = requireNonNull(sessionId);
        this.data = requireNonNull(data);
    }

    void apply(LobbyEvent event) {
        this.data = data.apply(event);
    }

    public String getSessionId() {
        return sessionId;
    }

    public LobbyData getData() {
        return data;
    }
}
