package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.domain.Lobby;
import app.dodb.guessimate.lobby.domain.SessionId;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.guessimate.session.api.query.FindDefaultDeckQuery;
import app.dodb.smd.api.event.EventHandler;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.event.ProcessingGroup;
import app.dodb.smd.api.query.QueryGateway;
import org.springframework.stereotype.Component;

import static app.dodb.guessimate.lobby.usecase.GuessimateLobbyUseCaseConfiguration.LOBBY_CREATION;

@Component
@ProcessingGroup(LOBBY_CREATION)
public class LobbyCreationEventHandler {

    private final EventPublisher eventPublisher;
    private final QueryGateway queryGateway;
    private final TabletopRepository tabletopRepository;

    public LobbyCreationEventHandler(EventPublisher eventPublisher,
                                     QueryGateway queryGateway,
                                     TabletopRepository tabletopRepository) {
        this.eventPublisher = eventPublisher;
        this.queryGateway = queryGateway;
        this.tabletopRepository = tabletopRepository;
    }

    @EventHandler
    public void on(SessionCreatedEvent event) {
        var sessionId = new SessionId(event.sessionId());
        var defaultDeck = queryGateway.send(new FindDefaultDeckQuery());

        var lobby = new Lobby(sessionId, defaultDeck, tabletopRepository.getDefault().id());
        lobby.consumeEvents().forEach(eventPublisher::publish);
    }
}
