package app.dodb.guessimate.session.api.deck;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record DeckTO(String name, List<String> cards) {

    public DeckTO {
        requireNonNull(name);
        cards = List.copyOf(cards);
    }

    public boolean contains(String value) {
        return cards.contains(value);
    }
}
