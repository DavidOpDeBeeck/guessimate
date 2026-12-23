package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public record Player(String userId, String username, String cardBack, Vote vote) {

    public Player {
        requireNonNull(userId);
        requireNonNull(username);
        requireNonNull(cardBack);
        requireNonNull(vote);
    }
}
