package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.ProcessingGroup;
import org.springframework.stereotype.Component;

import java.util.List;

import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.LOBBY_VIEW;

@Component
@ProcessingGroup(LOBBY_VIEW)
public class LobbyViewEventHandler {

    private final LobbyViewSpringRepository repository;

    public LobbyViewEventHandler(LobbyViewSpringRepository repository) {
        this.repository = repository;
    }

    @EventHandler
    public void on(LobbyEvent event) {
        switch (event) {
            case LobbyCreatedEvent e -> repository.save(new LobbyView(e.sessionId(), new LobbyData(e.configuration(), Round.fresh(), List.of())));
            case KeepAliveEvent _ -> {
                // Changes nothing, so there's nothing to save
            }
            default -> repository.findById(event.sessionId()).ifPresent(view -> {
                view.apply(event);
                repository.save(view);
            });
        }
    }
}
