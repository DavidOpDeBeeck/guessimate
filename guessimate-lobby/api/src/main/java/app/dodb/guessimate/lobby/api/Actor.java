package app.dodb.guessimate.lobby.api;

import app.dodb.smd.api.metadata.principal.Principal;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

import static java.util.Objects.requireNonNull;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = Actor.Person.class, name = "PERSON"),
    @JsonSubTypes.Type(value = Actor.Server.class, name = "SERVER")
})
public sealed interface Actor extends Principal {

    record Person(String userId) implements Actor {

        public Person {
            requireNonNull(userId);
        }
    }

    record Server() implements Actor {
    }
}
