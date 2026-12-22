package app.dodb.guessimate.session.api.command;

import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.command.Command;

import java.time.Duration;
import java.util.List;

import static java.util.Objects.requireNonNull;

/**
 * {@code votingTime} is the time between the first and the last vote. Null when that isn't known, or when someone didn't vote.
 */
public record AddEstimationCommand(String sessionId, DeckTO deck, List<String> estimates, Duration votingTime) implements Command<String> {

    public AddEstimationCommand {
        requireNonNull(sessionId);
        requireNonNull(deck);
        estimates = List.copyOf(estimates);
    }
}
