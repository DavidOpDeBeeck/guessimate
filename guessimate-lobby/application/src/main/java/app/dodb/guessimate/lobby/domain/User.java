package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Seat;

import static java.util.Objects.requireNonNull;

public record User(UserId userId, Username username, String cardBack, Seat seat, Reaction reaction) {

    public User {
        requireNonNull(userId);
        requireNonNull(username);
        requireNonNull(cardBack);
        requireNonNull(seat);
        requireNonNull(reaction);
    }

    public User(UserId userId, Username username, String cardBack) {
        this(userId, username, cardBack, new Seat.Undecided(), new Reaction.None());
    }

    public User withUsername(Username username) {
        return new User(userId, username, cardBack, seat, reaction);
    }

    public User withCardBack(String cardBack) {
        return new User(userId, username, cardBack, seat, reaction);
    }

    public User withSeat(Seat seat) {
        return new User(userId, username, cardBack, seat, reaction);
    }

    public User withReaction(Reaction reaction) {
        return new User(userId, username, cardBack, seat, reaction);
    }
}
