package app.dodb.guessimate.lobby.drivingadapter.timer;

import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import app.dodb.smd.api.metadata.Metadata;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ScheduledExecutorService;

import static java.time.Duration.between;
import static java.time.ZoneId.systemDefault;
import static java.util.concurrent.Executors.newScheduledThreadPool;
import static java.util.concurrent.TimeUnit.NANOSECONDS;

@Component
@ProcessingGroup("estimation_timer_process_manager")
public class EstimationTimerProcessManager {

    private static final ScheduledExecutorService scheduler = newScheduledThreadPool(5);

    private final CommandGateway commandGateway;

    public EstimationTimerProcessManager(CommandGateway commandGateway) {
        this.commandGateway = commandGateway;
    }

    @EventHandler
    public void on(EstimationStartedEvent event, Metadata metadata) {
        if (event.timer() instanceof RoundTimer.Running(var expiresAt)) {
            tryToCompleteAt(expiresAt, event.sessionId(), metadata);
        }
    }

    @EventHandler
    public void on(RevealScheduledEvent event, Metadata metadata) {
        tryToCompleteAt(event.revealAt(), event.sessionId(), metadata);
    }

    private void tryToCompleteAt(Instant moment, String sessionId, Metadata metadata) {
        var timeOfEvent = metadata.timestamp().atZone(systemDefault()).toInstant();
        var waitTimeInNanos = Math.max(0, between(timeOfEvent, moment).toNanos());

        scheduler.schedule(() -> commandGateway.send(new TryCompleteEstimationCommand(sessionId)), waitTimeInNanos, NANOSECONDS);
    }
}

