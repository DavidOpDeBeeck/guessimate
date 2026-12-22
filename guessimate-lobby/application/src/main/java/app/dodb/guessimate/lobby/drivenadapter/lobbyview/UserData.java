package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Seat;

import static java.util.Objects.requireNonNull;

public record UserData(String userId, String username, String cardBack, Seat seat, Reaction reaction) {

    public UserData {
        requireNonNull(userId);
        requireNonNull(username);
        requireNonNull(cardBack);
        requireNonNull(seat);
        requireNonNull(reaction);
    }

    /**
     * Someone who has just connected.
     */
    public UserData(String userId, String username, String cardBack) {
        this(userId, username, cardBack, new Seat.Undecided(), new Reaction.None());
    }

    public UserData withUsername(String username) {
        return new UserData(userId, username, cardBack, seat, reaction);
    }

    public UserData withCardBack(String cardBack) {
        return new UserData(userId, username, cardBack, seat, reaction);
    }

    public UserData withSeat(Seat seat) {
        return new UserData(userId, username, cardBack, seat, reaction);
    }

    public UserData withReaction(Reaction reaction) {
        return new UserData(userId, username, cardBack, seat, reaction);
    }
}
