package app.dodb.guessimate.lobby.drivingadapter.activity;

import app.dodb.guessimate.lobby.api.command.CheckLobbyActivityCommand;
import app.dodb.guessimate.lobby.api.query.FindActiveLobbiesQuery;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.query.QueryGateway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CheckLobbyActivityJobTest {

    @Mock
    private QueryGateway queryGateway;
    @Mock
    private CommandGateway commandGateway;

    @Test
    void checksTheOtherLobbiesWhenOneFails() {
        when(queryGateway.send(new FindActiveLobbiesQuery())).thenReturn(List.of("broken", "fine"));
        when(commandGateway.send(new CheckLobbyActivityCommand("broken"))).thenThrow(new IllegalStateException());

        new CheckLobbyActivityJob(queryGateway, commandGateway).schedule();

        verify(commandGateway).send(new CheckLobbyActivityCommand("fine"));
    }
}
