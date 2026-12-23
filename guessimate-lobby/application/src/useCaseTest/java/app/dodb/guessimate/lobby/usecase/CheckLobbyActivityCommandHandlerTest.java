package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.CheckLobbyActivityCommand;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.domain.UserId;
import app.dodb.guessimate.lobby.usecase.stubs.UserConnectivityCheckerStub;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.SERVER;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class CheckLobbyActivityCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private UserConnectivityCheckerStub connectivity;

    @Test
    void checkLobbyActivityCommand_someoneIsGone_disconnectsThem() {
        connectivity.setConnected(new UserId(BEN.userId()), true);

        fixture.given(ANNA_JOINED, BEN_JOINED)
            .when(SERVER, new CheckLobbyActivityCommand(SESSION))
            .expectEvents(ANNA_LEFT, new KeepAliveEvent(SESSION));
    }

    @Test
    void checkLobbyActivityCommand_everyoneIsThere_onlySaysTheServerIsToo() {
        connectivity.setConnected(new UserId(ANNA.userId()), true);

        fixture.given(ANNA_JOINED)
            .when(SERVER, new CheckLobbyActivityCommand(SESSION))
            .expectEvents(new KeepAliveEvent(SESSION));
    }

    @Test
    void checkLobbyActivityCommand_emptyLobby_isIgnored() {
        fixture.given()
            .when(SERVER, new CheckLobbyActivityCommand(SESSION))
            .expectNoEvents();
    }
}
