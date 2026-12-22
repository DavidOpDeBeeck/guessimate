package app.dodb.guessimate.lobby.api.event;

import static java.util.Objects.requireNonNull;

public record UserInfo(String userId, String username, String cardBack, Seat seat, Reaction reaction, boolean self) {

    public UserInfo {
        requireNonNull(userId);
        requireNonNull(username);
        requireNonNull(cardBack);
        requireNonNull(seat);
        requireNonNull(reaction);
    }
}
