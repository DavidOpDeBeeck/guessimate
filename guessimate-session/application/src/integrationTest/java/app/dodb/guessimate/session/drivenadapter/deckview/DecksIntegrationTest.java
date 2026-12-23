package app.dodb.guessimate.session.drivenadapter.deckview;

import app.dodb.guessimate.session.IntegrationTest;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.guessimate.session.api.query.FindAllDecksQuery;
import app.dodb.guessimate.session.api.query.FindDeckByNameQuery;
import app.dodb.guessimate.session.api.query.FindDefaultDeckQuery;
import app.dodb.guessimate.session.port.DeckQueryRepository;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.List;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class DecksIntegrationTest {

    @Inject
    private DeckQueryRepository decks;

    @Test
    void find_allDecks_givesThemInOrder() {
        assertThat(decks.find(new FindAllDecksQuery())).containsExactly(
            FIBONACCI,
            new DeckTO("Fibonacci", List.of("0", "1", "2", "3", "5", "8", "13", "21")),
            new DeckTO("Powers of 2", List.of("0", "1", "2", "4", "8", "16", "32", "64")),
            T_SHIRT,
            new DeckTO("Sequential", List.of("1", "2", "3", "4", "5", "6", "7", "8")),
            new DeckTO("Risk Level", List.of("L", "M", "H"))
        );
    }

    @Test
    void find_defaultDeck_givesModifiedFibonacci() {
        assertThat(decks.find(new FindDefaultDeckQuery())).isEqualTo(FIBONACCI);
    }

    @Test
    void find_deckByName_givesThatDeck() {
        assertThat(decks.find(new FindDeckByNameQuery("T-shirt"))).contains(T_SHIRT);
    }

    @Test
    void find_unknownDeck_isEmpty() {
        assertThat(decks.find(new FindDeckByNameQuery("unknown"))).isEmpty();
    }
}
