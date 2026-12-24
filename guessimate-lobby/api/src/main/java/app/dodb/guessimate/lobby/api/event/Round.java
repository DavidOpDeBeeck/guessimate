package app.dodb.guessimate.lobby.api.event;

import app.dodb.guessimate.session.api.deck.DeckTO;

import java.util.List;

import static java.util.Objects.requireNonNull;

public sealed interface Round {

    record Voting(RoundTimer timer, Countdown countdown) implements Round {

        public Voting {
            requireNonNull(timer);
            requireNonNull(countdown);
        }
    }

    record Revealed(String estimationId, DeckTO deck, List<Player> players) implements Round {

        public Revealed {
            requireNonNull(estimationId);
            requireNonNull(deck);
            players = List.copyOf(players);
        }
    }

    static Round fresh() {
        return start(new RoundTimer.Off());
    }

    static Round start(RoundTimer timer) {
        return new Voting(timer, new Countdown.NotStarted());
    }

    default Round withTimer(RoundTimer timer) {
        return switch (this) {
            case Voting(_, var countdown) -> new Voting(timer, countdown);
            case Revealed _ -> throw new IllegalStateException("The cards are already revealed");
        };
    }

    default Round withCountdown(Countdown countdown) {
        return switch (this) {
            case Voting(var timer, _) -> new Voting(timer, countdown);
            case Revealed _ -> throw new IllegalStateException("The cards are already revealed");
        };
    }
}
