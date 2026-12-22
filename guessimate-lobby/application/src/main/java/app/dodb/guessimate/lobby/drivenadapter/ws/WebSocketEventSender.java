package app.dodb.guessimate.lobby.drivenadapter.ws;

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

import java.util.concurrent.ExecutorService;

import static java.util.concurrent.Executors.newSingleThreadExecutor;
import static org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization;

@Component
@ProcessingGroup("web_socket_sender")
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
        contextManager.getContextsBySessionId(event.sessionId()).forEach(context -> send(context, event));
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
