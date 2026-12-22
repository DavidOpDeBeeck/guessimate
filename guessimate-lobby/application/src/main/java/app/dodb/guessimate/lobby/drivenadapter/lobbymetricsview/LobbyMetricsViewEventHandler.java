package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.springframework.stereotype.Component;

import java.time.Instant;

import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.LOBBY_METRICS_VIEW;

@Component
@ProcessingGroup(LOBBY_METRICS_VIEW)
public class LobbyMetricsViewEventHandler {

    private final LobbyMetricsViewSpringRepository repository;

    public LobbyMetricsViewEventHandler(LobbyMetricsViewSpringRepository repository) {
        this.repository = repository;
    }

    @EventHandler
    public void on(LobbyCreatedEvent event, Instant timestamp) {
        repository.save(new LobbyMetricsView(event.sessionId(), timestamp));
    }

    @EventHandler
    public void on(UserConnectedEvent event, Instant timestamp) {
        updateView(event.sessionId(), view -> view.apply(event, timestamp));
    }

    @EventHandler
    public void on(UserDisconnectedEvent event, Instant timestamp) {
        updateView(event.sessionId(), view -> view.apply(event, timestamp));
    }

    @EventHandler
    public void on(EstimationStartedEvent event, Instant timestamp) {
        updateView(event.sessionId(), view -> view.apply(event, timestamp));
    }

    @EventHandler
    public void on(EstimationCompletedEvent event, Instant timestamp) {
        updateView(event.sessionId(), view -> view.apply(event, timestamp));
    }

    @EventHandler
    public void on(EstimateSetEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(EstimateClearedEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(DeckSetEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(TabletopSetEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(AutoRevealEnabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(AutoRevealDisabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(AutoJoinUpdatedEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(TimerDurationSetEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(TrickThrowsEnabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(TrickThrowsDisabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(ReactionsEnabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(ReactionsDisabledEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    @EventHandler
    public void on(UserRoleSetEvent event, Instant timestamp) {
        updateLastActivity(event.sessionId(), timestamp);
    }

    private void updateLastActivity(String sessionId, Instant timestamp) {
        updateView(sessionId, view -> view.updateLastActivity(timestamp));
    }

    private void updateView(String sessionId, java.util.function.Consumer<LobbyMetricsView> updater) {
        repository.findById(sessionId)
            .ifPresent(view -> {
                updater.accept(view);
                repository.save(view);
            });
    }
}
