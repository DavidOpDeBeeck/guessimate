package app.dodb.guessimate.lobby.api.event;

import app.dodb.guessimate.lobby.api.Actor;

import static java.util.Objects.requireNonNull;

public record SentEvent(Actor by, WebSocketEvent event) {

    public SentEvent {
        requireNonNull(by);
        requireNonNull(event);
    }
}
