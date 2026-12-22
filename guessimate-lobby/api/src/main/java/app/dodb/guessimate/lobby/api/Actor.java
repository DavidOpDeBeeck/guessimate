package app.dodb.guessimate.lobby.api;

import app.dodb.smd.api.metadata.principal.Principal;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import static java.util.Objects.requireNonNull;

/**
 * Who did something. SMD passes it on from a command to all events and commands that follow from it, and stores it with
 * an event under its class name. So don't move or rename these.
 */
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Actor.Person.class, name = "PERSON"),
    @JsonSubTypes.Type(value = Actor.Server.class, name = "SERVER")
})
public sealed interface Actor extends Principal {

    /**
     * Someone in a lobby.
     */
    record Person(String userId) implements Actor {

        public Person {
            requireNonNull(userId);
        }
    }

    /**
     * The server itself, such as when a timer ends. Also for a request over HTTP, which doesn't say who it's from.
     */
    record Server() implements Actor {
    }
}
