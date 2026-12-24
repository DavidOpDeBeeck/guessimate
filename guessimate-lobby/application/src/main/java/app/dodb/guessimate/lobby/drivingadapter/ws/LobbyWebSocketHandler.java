package app.dodb.guessimate.lobby.drivingadapter.ws;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.command.DisconnectUserFromLobbyCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.metadata.Metadata;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.function.UnaryOperator;

@Component
public class LobbyWebSocketHandler extends TextWebSocketHandler {

    private final CommandGateway commandGateway;
    private final WebSocketContextManager contextManager;

    public LobbyWebSocketHandler(CommandGateway commandGateway,
                                 WebSocketContextManager contextManager) {
        this.commandGateway = commandGateway;
        this.contextManager = contextManager;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        var context = contextManager.addSession(session);
        commandGateway.send(new ConnectUserToLobbyCommand(context.sessionId(), context.userName(), context.cardBack()), by(context));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        var context = contextManager.getContextBy(session);
        commandGateway.send(new UserActionCommand<>(context.sessionId(), context.receive(message)), by(context));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus closeStatus) {
        var context = contextManager.getContextBy(session);
        contextManager.unsubscribe(context.sessionId(), context.userId());
        try {
            commandGateway.send(new DisconnectUserFromLobbyCommand(context.sessionId()), by(context));
        } finally {
            contextManager.removeSession(session);
        }
    }

    private static UnaryOperator<Metadata> by(WebSocketContext context) {
        return metadata -> metadata.withPrincipal(new Actor.Person(context.userId()));
    }
}
