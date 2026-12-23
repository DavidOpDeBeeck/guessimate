package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.deck.DeckTO;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record Votes(DeckTO deck, List<String> estimates, Turnout turnout) {

    public Votes {
        requireNonNull(deck);
        estimates = List.copyOf(estimates);
        requireNonNull(turnout);
    }
}
