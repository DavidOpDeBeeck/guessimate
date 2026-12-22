package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.session.api.deck.DeckTO;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

import static java.util.Objects.requireNonNull;

/**
 * @param votingTime the time between the first and the last vote. Empty when that isn't known, or when someone didn't vote.
 */
public record Votes(DeckTO deck, List<String> estimates, Optional<Duration> votingTime) {

    public Votes {
        requireNonNull(deck);
        estimates = List.copyOf(estimates);
        requireNonNull(votingTime);
    }
}
