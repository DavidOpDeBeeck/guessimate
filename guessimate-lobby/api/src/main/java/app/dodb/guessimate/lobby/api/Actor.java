package app.dodb.guessimate.lobby.api;

import app.dodb.smd.api.metadata.principal.Principal;

import static java.util.Objects.requireNonNull;

public sealed interface Actor extends Principal {

    record Person(String userId) implements Actor {

        public Person {
            requireNonNull(userId);
        }
    }

    record Server() implements Actor {
    }
}
