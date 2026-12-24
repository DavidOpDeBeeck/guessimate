package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.DisconnectUserFromLobbyCommand;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class DisconnectUserFromLobbyCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void disconnectUserFromLobbyCommand_leavesTheLobby() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new DisconnectUserFromLobbyCommand(SESSION))
            .expectEvents(ANNA_LEFT);
    }

    @Test
    void disconnectUserFromLobbyCommand_withACardOnTheTable_onlyLeaves() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(ANNA, new DisconnectUserFromLobbyCommand(SESSION))
            .expectEvents(ANNA_LEFT);
    }

    @Test
    void disconnectUserFromLobbyCommand_lastOneStillThinking_schedulesTheReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(BEN, new DisconnectUserFromLobbyCommand(SESSION))
            .expectEvents(BEN_LEFT, REVEAL_SCHEDULED);
    }
}
