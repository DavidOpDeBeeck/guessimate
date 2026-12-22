package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.DISABLED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;

class LobbyTest {

    @Test
    void newLobby_hasAutoRevealReactionsAndTrickThrowsEnabled() {
        var lobby = new Lobby(new SessionId(SESSION_ID_VALUE), aDeckTO(), TABLETOP_VALUE);

        assertThat(lobby.snapshotFor(new UserId(USER_ID_VALUE)).configuration())
            .isEqualTo(new LobbyConfiguration(aDeckTO(), TABLETOP_VALUE, true, AutoJoin.DISABLED, DISABLED, true, true));
    }
}
