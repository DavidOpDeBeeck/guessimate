package app.dodb.guessimate.lobby.drivenadapter.ws;

import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.WebSocketEvent;
import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContext;
import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContextManager;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;

import java.util.Optional;
import java.util.concurrent.ExecutorService;

import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.WEB_SOCKET_SENDER;
import static java.util.concurrent.Executors.newSingleThreadExecutor;
import static org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization;

@Component
@ProcessingGroup(WEB_SOCKET_SENDER)
public class WebSocketEventSender implements DisposableBean {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebSocketEventSender.class);

    private final WebSocketContextManager contextManager;
    private final ExecutorService executor = newSingleThreadExecutor();

    public WebSocketEventSender(WebSocketContextManager contextManager) {
        this.contextManager = contextManager;
    }

    /**
     * Sends after the commit, as a browser may ask for what an event is about as soon as it arrives.
     */
    @EventHandler
    public void on(WebSocketEvent event) {
        registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                executor.execute(() -> send(event));
            }
        });
    }

    private void send(WebSocketEvent event) {
        if (event instanceof LobbyInfoSetEvent snapshot) {
            sendAndSubscribe(snapshot);
            return;
        }
        contextManager.getContextsBySessionId(event.sessionId()).forEach(context -> send(context, event));
    }

    /**
     * A snapshot is for the one who connected. Subscribing them here, in line with the events, gives them everything
     * that happens after the snapshot, and nothing that's already in it.
     */
    private void sendAndSubscribe(LobbyInfoSetEvent snapshot) {
        snapshot.users().stream()
            .filter(UserInfo::self)
            .map(UserInfo::userId)
            .map(contextManager::getContextByUserId)
            .flatMap(Optional::stream)
            .forEach(context -> {
                send(context, snapshot);
                contextManager.subscribe(snapshot.sessionId(), context.userId());
            });
    }

    private void send(WebSocketContext context, WebSocketEvent event) {
        try {
            context.send(event);
        } catch (RuntimeException e) {
            LOGGER.warn("Could not send {} to user {}", event.getClass().getSimpleName(), context.userId(), e);
        }
    }

    @Override
    public void destroy() {
        executor.shutdown();
    }
}
