package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.domain.SessionId;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NON_EXISTENT_SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class LobbyViewJpaRepositoryIntegrationTest {

    private static final SessionId NON_EXISTENT_SESSION_ID = new SessionId(NON_EXISTENT_SESSION_ID_VALUE);

    @Inject
    EntityManager entityManager;
    @Inject
    LobbyViewJpaRepository repository;

    @Test
    void findBySessionId_whenLobbyExists_returnsLobby() {
        var sessionId = new SessionId(UUID.randomUUID().toString());
        entityManager.persist(new LobbyView(sessionId.value(), new LobbyData(aLobbyConfiguration(), Round.fresh(), List.of())));

        var actual = repository.findBySessionId(sessionId);

        assertThat(actual).isPresent();
    }

    @Test
    void findBySessionId_whenLobbyDoesNotExist_returnsEmpty() {
        var actual = repository.findBySessionId(NON_EXISTENT_SESSION_ID);

        assertThat(actual).isEmpty();
    }
}
