package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.query.FindActiveLobbiesQuery;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyData;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyView;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.UserData;
import app.dodb.smd.api.query.bus.QueryBus;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class FindActiveLobbiesQueryIntegrationTest {

    @Inject
    QueryBus queryBus;
    @Inject
    EntityManager entityManager;

    @Test
    void whenLobbyHasUsers_returnsSessionId() {
        var lobbyData = new LobbyData(aLobbyConfiguration(), Round.fresh(), List.of(new UserData(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE)));
        entityManager.persist(new LobbyView(SESSION_ID_VALUE, lobbyData));

        var actual = queryBus.send(new FindActiveLobbiesQuery());

        assertThat(actual).contains(SESSION_ID_VALUE);
    }

    @Test
    void whenLobbyHasNoUsers_doesNotReturnSessionId() {
        entityManager.persist(new LobbyView(SESSION_ID_VALUE, new LobbyData(aLobbyConfiguration(), Round.fresh(), List.of())));

        var actual = queryBus.send(new FindActiveLobbiesQuery());

        assertThat(actual).doesNotContain(SESSION_ID_VALUE);
    }
}
