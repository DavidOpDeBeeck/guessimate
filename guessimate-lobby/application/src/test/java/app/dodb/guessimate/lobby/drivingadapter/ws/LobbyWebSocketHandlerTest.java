package app.dodb.guessimate.lobby.drivingadapter.ws;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.command.DisconnectUserFromLobbyCommand;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.metadata.Metadata;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

import java.time.Instant;
import java.util.Optional;
import java.util.function.UnaryOperator;

import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LobbyWebSocketHandlerTest {

    @Mock
    private CommandGateway commandGateway;
    @Mock
    private WebSocketContextManager contextManager;
    @Mock
    private WebSocketSession webSocketSession;

    @Test
    void addsSocketBeforeDispatchingConnectCommand() {
        WebSocketContext context = mock(WebSocketContext.class);

        when(contextManager.addSession(webSocketSession)).thenReturn(context);
        when(context.sessionId()).thenReturn("session");
        when(context.userId()).thenReturn("user");
        when(context.userName()).thenReturn(Optional.of("Alice"));

        LobbyWebSocketHandler handler = new LobbyWebSocketHandler(commandGateway, contextManager);

        handler.afterConnectionEstablished(webSocketSession);

        InOrder inOrder = inOrder(contextManager, commandGateway);
        inOrder.verify(contextManager).addSession(webSocketSession);
        inOrder.verify(commandGateway).send(eq(new ConnectUserToLobbyCommand("session", Optional.of("Alice"), Optional.empty())), by("user"));
    }

    @Test
    void unsubscribesSocketBeforeDispatchingDisconnectCommand() {
        WebSocketContext context = mock(WebSocketContext.class);
        when(contextManager.getContextBy(webSocketSession)).thenReturn(context);
        when(context.sessionId()).thenReturn("session");
        when(context.userId()).thenReturn("user");

        LobbyWebSocketHandler handler = new LobbyWebSocketHandler(commandGateway, contextManager);

        handler.afterConnectionClosed(webSocketSession, CloseStatus.NORMAL);

        InOrder inOrder = inOrder(contextManager, commandGateway);
        inOrder.verify(contextManager).getContextBy(webSocketSession);
        inOrder.verify(contextManager).unsubscribe("session", "user");
        inOrder.verify(contextManager).removeSession(webSocketSession);
        inOrder.verify(commandGateway).send(eq(new DisconnectUserFromLobbyCommand("session")), by("user"));
    }

    private static UnaryOperator<Metadata> by(String userId) {
        return argThat(update -> update.apply(Metadata.at(Instant.EPOCH)).principal().equals(new Actor.Person(userId)));
    }
}
