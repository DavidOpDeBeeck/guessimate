package app.dodb.guessimate.lobby.api.event;

import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.event.SubjectId;

import static java.util.Objects.requireNonNull;

public record DeckSetEvent(@SubjectId("lobby") String sessionId, DeckTO deck) implements WebSocketEvent, LobbyEvent {

    public DeckSetEvent {
        requireNonNull(sessionId);
        requireNonNull(deck);
    }
}
