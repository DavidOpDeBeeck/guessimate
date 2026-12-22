package app.dodb.guessimate.lobby.drivingadapter.ws;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.command.CheckLobbyActivityCommand;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyData;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyView;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyViewSpringRepository;
import app.dodb.smd.api.command.CommandGateway;
import com.jayway.jsonpath.JsonPath;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.util.List;
import java.util.Map;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContext.SESSION_ID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED;

/**
 * From one browser to the others. Commands run on the lobby's own thread, which can't see a transaction of the test, so
 * this one has none.
 */
@IntegrationTest
@Transactional(propagation = NOT_SUPPORTED)
class WhoDidItIntegrationTest {

    private static final String LOBBY = "who-did-it";

    @Inject
    LobbyWebSocketHandler handler;
    @Inject
    LobbyViewSpringRepository repository;
    @Inject
    CommandGateway commandGateway;

    private final WebSocketSession browser = mock(WebSocketSession.class);

    @BeforeEach
    void setUp() {
        repository.save(new LobbyView(LOBBY, new LobbyData(aLobbyConfiguration(), Round.fresh(), List.of())));
        when(browser.getId()).thenReturn(USER_ID_VALUE);
        when(browser.isOpen()).thenReturn(true);
        when(browser.getAttributes()).thenReturn(Map.of(SESSION_ID, LOBBY));
    }

    @AfterEach
    void tearDown() {
        handler.afterConnectionClosed(browser, CloseStatus.NORMAL);
        repository.deleteById(LOBBY);
    }

    @Test
    void everyEventSaysWhoDidIt() throws Exception {
        handler.afterConnectionEstablished(browser);
        handler.handleMessage(browser, new TextMessage("""
            {"type": "SetReactionsEnabledCommand", "enabled": false}"""));
        commandGateway.send(new CheckLobbyActivityCommand(LOBBY));

        var sent = ArgumentCaptor.forClass(TextMessage.class);
        verify(browser, timeout(5000).times(3)).sendMessage(sent.capture());

        var person = Map.of("type", "PERSON", "userId", USER_ID_VALUE);
        var server = Map.of("type", "SERVER");
        assertThat(sent.getAllValues())
            .extracting(message -> read(message, "$.event.type"), message -> read(message, "$.by"))
            .containsExactly(
                tuple("LobbyInfoSetEvent", person),
                tuple("ReactionsDisabledEvent", person),
                tuple("KeepAliveEvent", server));
    }

    private static Object read(TextMessage message, String path) {
        return JsonPath.read(message.getPayload(), path);
    }
}
