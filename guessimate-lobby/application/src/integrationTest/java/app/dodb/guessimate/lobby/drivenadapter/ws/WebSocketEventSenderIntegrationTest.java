package app.dodb.guessimate.lobby.drivenadapter.ws;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContextManager;
import app.dodb.smd.api.event.EventPublisher;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.Map;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContext.SESSION_ID;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED;

@IntegrationTest
@Transactional(propagation = NOT_SUPPORTED)
class WebSocketEventSenderIntegrationTest {

    @Inject
    EventPublisher eventPublisher;
    @Inject
    WebSocketContextManager contextManager;
    @Inject
    PlatformTransactionManager transactionManager;

    private WebSocketSession session;
    private WebSocketSession anotherSession;

    @BeforeEach
    void setUp() {
        session = connect(USER_ID_VALUE);
        anotherSession = connect(ANOTHER_USER_ID_VALUE);
    }

    @AfterEach
    void tearDown() {
        contextManager.removeSession(session);
        contextManager.removeSession(anotherSession);
    }

    /**
     * A browser can ask for the saved estimation as soon as it hears about it.
     */
    @Test
    void sendsOnlyAfterCommit() throws Exception {
        new TransactionTemplate(transactionManager).executeWithoutResult(_ -> {
            eventPublisher.publish(new KeepAliveEvent(SESSION_ID_VALUE));

            verifyNothingSent();
        });

        verify(session, timeout(5000)).sendMessage(any(TextMessage.class));
    }

    @Test
    void sendsNothingAfterRollback() {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            eventPublisher.publish(new KeepAliveEvent(SESSION_ID_VALUE));
            status.setRollbackOnly();
        });

        verifyNothingSent();
    }

    @Test
    void sendsToOthers_whenOneConnectionIsClosing() throws Exception {
        doThrow(new IllegalStateException("closing")).when(session).sendMessage(any());
        doThrow(new IllegalStateException("closing")).when(anotherSession).sendMessage(any());

        eventPublisher.publish(new KeepAliveEvent(SESSION_ID_VALUE));

        verify(session, timeout(5000)).sendMessage(any(TextMessage.class));
        verify(anotherSession, timeout(5000)).sendMessage(any(TextMessage.class));
    }

    private void verifyNothingSent() {
        try {
            verify(session, after(300).never()).sendMessage(any());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private WebSocketSession connect(String userId) {
        var session = mock(WebSocketSession.class);
        when(session.getId()).thenReturn(userId);
        when(session.getAttributes()).thenReturn(Map.of(SESSION_ID, SESSION_ID_VALUE));
        contextManager.addSession(session);
        contextManager.subscribe(SESSION_ID_VALUE, userId);
        return session;
    }
}
