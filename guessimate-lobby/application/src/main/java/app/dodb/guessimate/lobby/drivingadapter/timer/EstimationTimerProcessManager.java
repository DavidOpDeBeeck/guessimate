package app.dodb.guessimate.lobby.drivingadapter.timer;

import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ScheduledExecutorService;

import static app.dodb.guessimate.lobby.drivingadapter.GuessimateLobbyDrivingAdapterConfiguration.ESTIMATION_TIMER_PROCESS_MANAGER;
import static java.time.Duration.between;
import static java.util.concurrent.Executors.newScheduledThreadPool;
import static java.util.concurrent.TimeUnit.NANOSECONDS;

@Component
@ProcessingGroup(ESTIMATION_TIMER_PROCESS_MANAGER)
public class EstimationTimerProcessManager {

    private static final ScheduledExecutorService scheduler = newScheduledThreadPool(5);

    private final CommandGateway commandGateway;

    public EstimationTimerProcessManager(CommandGateway commandGateway) {
        this.commandGateway = commandGateway;
    }

    @EventHandler
    public void on(EstimationStartedEvent event, Instant timestamp) {
        tryToCompleteWhenTimeIsUp(event.timer(), event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(RoundTimerSetEvent event, Instant timestamp) {
        tryToCompleteWhenTimeIsUp(event.timer(), event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(RevealScheduledEvent event, Instant timestamp) {
        tryToCompleteAt(event.revealAt(), event.sessionId(), timestamp);
    }

    private void tryToCompleteWhenTimeIsUp(RoundTimer timer, String sessionId, Instant timestamp) {
        if (timer instanceof RoundTimer.Running(var expiresAt)) {
            tryToCompleteAt(expiresAt, sessionId, timestamp);
        }
    }

    private void tryToCompleteAt(Instant moment, String sessionId, Instant timestamp) {
        var waitTimeInNanos = Math.max(0, between(timestamp, moment).toNanos());

        scheduler.schedule(() -> commandGateway.send(new TryCompleteEstimationCommand(sessionId)), waitTimeInNanos, NANOSECONDS);
    }
}
