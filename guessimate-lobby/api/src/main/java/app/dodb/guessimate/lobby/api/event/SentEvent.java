package app.dodb.guessimate.lobby.api.event;

import app.dodb.guessimate.lobby.api.Actor;

import static java.util.Objects.requireNonNull;

/**
 * How every event goes to a browser.
 */
public record SentEvent(Actor by, WebSocketEvent event) {

    public SentEvent {
        requireNonNull(by);
        requireNonNull(event);
    }
}
