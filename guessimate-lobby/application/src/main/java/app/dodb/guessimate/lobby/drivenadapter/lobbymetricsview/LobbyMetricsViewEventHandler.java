package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.function.Consumer;

import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.LOBBY_METRICS_VIEW;

@Component
@ProcessingGroup(LOBBY_METRICS_VIEW)
public class LobbyMetricsViewEventHandler {

    private final LobbyMetricsViewSpringRepository repository;

    public LobbyMetricsViewEventHandler(LobbyMetricsViewSpringRepository repository) {
        this.repository = repository;
    }

    /**
     * Flushes, so that a failure belongs to its event and only the lobbies in the same lane wait. At the commit it would
     * hold up all of them.
     */
    @EventHandler
    public void on(LobbyEvent event, Instant timestamp) {
        switch (event) {
            case LobbyCreatedEvent _ -> repository.saveAndFlush(new LobbyMetricsView(event.sessionId(), timestamp));
            case UserConnectedEvent e -> update(event, view -> view.apply(e, timestamp));
            case UserDisconnectedEvent e -> update(event, view -> view.apply(e, timestamp));
            case EstimationStartedEvent e -> update(event, view -> view.apply(e, timestamp));
            case EstimationCompletedEvent e -> update(event, view -> view.apply(e, timestamp));
            case EstimateSetEvent _, EstimateClearedEvent _, UserRoleSetEvent _, DeckSetEvent _, TabletopSetEvent _,
                 AutoRevealEnabledEvent _, AutoRevealDisabledEvent _, AutoJoinUpdatedEvent _, TimerDurationSetEvent _,
                 TrickThrowsEnabledEvent _, TrickThrowsDisabledEvent _, ReactionsEnabledEvent _, ReactionsDisabledEvent _ ->
                update(event, view -> view.updateLastActivity(timestamp));
            case ReactionSetEvent _, ReactionClearedEvent _, CardBackSetEvent _, UsernameSetEvent _,
                 RevealScheduledEvent _, RevealCancelledEvent _, KeepAliveEvent _ -> {
                // Doesn't count as activity
            }
        }
    }

    private void update(LobbyEvent event, Consumer<LobbyMetricsView> change) {
        repository.findById(event.sessionId()).ifPresent(view -> {
            change.accept(view);
            repository.saveAndFlush(view);
        });
    }
}
