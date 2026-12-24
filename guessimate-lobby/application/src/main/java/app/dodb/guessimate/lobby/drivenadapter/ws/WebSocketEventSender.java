package app.dodb.guessimate.lobby.drivenadapter.ws;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.SentEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.WebSocketEvent;
import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContext;
import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContextManager;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.Optional;

import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.WEB_SOCKET_SENDER;

@Component
@ProcessingGroup(WEB_SOCKET_SENDER)
public class WebSocketEventSender {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebSocketEventSender.class);

    private final WebSocketContextManager contextManager;

    public WebSocketEventSender(WebSocketContextManager contextManager) {
        this.contextManager = contextManager;
    }

    @EventHandler
    public void on(WebSocketEvent event, Actor actor) {
        var message = new SentEvent(actor, event);
        if (event instanceof LobbyInfoSetEvent snapshot) {
            sendAndSubscribe(message, snapshot);
            return;
        }
        contextManager.getContextsBySessionId(event.sessionId()).forEach(context -> send(context, message));
    }

    private void sendAndSubscribe(SentEvent message, LobbyInfoSetEvent snapshot) {
        snapshot.users().stream()
            .filter(UserInfo::self)
            .map(UserInfo::userId)
            .map(contextManager::getContextByUserId)
            .flatMap(Optional::stream)
            .forEach(context -> {
                send(context, message);
                contextManager.subscribe(snapshot.sessionId(), context.userId());
            });
    }

    private void send(WebSocketContext context, SentEvent message) {
        try {
            context.send(message);
        } catch (RuntimeException e) {
            LOGGER.warn("Could not send {} to user {}", message.event().getClass().getSimpleName(), context.userId(), e);
        }
    }
}
