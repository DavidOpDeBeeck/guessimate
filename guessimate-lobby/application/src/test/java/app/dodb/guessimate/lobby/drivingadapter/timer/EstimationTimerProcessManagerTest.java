package app.dodb.guessimate.lobby.drivingadapter.timer;

import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.metadata.Metadata;
import app.dodb.smd.api.metadata.principal.SimplePrincipal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.concurrent.CompletableFuture;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EstimationTimerProcessManagerTest {

    private static final Instant NOW = Instant.now();

    @Mock
    private CommandGateway commandGateway;

    /**
     * Events are handled on the lobby's own thread. Sending a lobby command from there would wait for itself.
     */
    @Test
    void sendsCommandFromAnotherThread_evenWhenAlreadyExpired() throws Exception {
        var sender = new CompletableFuture<Thread>();
        when(commandGateway.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE))).thenAnswer(_ -> {
            sender.complete(Thread.currentThread());
            return null;
        });

        new EstimationTimerProcessManager(commandGateway).on(
            new EstimationStartedEvent(SESSION_ID_VALUE, NOW.minusSeconds(1)),
            new Metadata(SimplePrincipal.create(), NOW, null)
        );

        assertThat(sender.get(5, SECONDS)).isNotSameAs(Thread.currentThread());
    }

    @Test
    void sendsCommandWhenRevealIsDue() throws Exception {
        var sentAt = new CompletableFuture<Instant>();
        when(commandGateway.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE))).thenAnswer(_ -> {
            sentAt.complete(Instant.now());
            return null;
        });
        var now = Instant.now();
        var revealAt = now.plusMillis(200);

        new EstimationTimerProcessManager(commandGateway).on(
            new RevealScheduledEvent(SESSION_ID_VALUE, revealAt),
            new Metadata(SimplePrincipal.create(), now, null)
        );

        assertThat(sentAt.get(5, SECONDS)).isAfterOrEqualTo(revealAt);
    }
}
