package app.dodb.guessimate.lobby.api.cardback;

import static java.util.Objects.requireNonNull;

public record CardBackTO(String id, String name) {

    public CardBackTO {
        requireNonNull(id);
        requireNonNull(name);
    }
}
