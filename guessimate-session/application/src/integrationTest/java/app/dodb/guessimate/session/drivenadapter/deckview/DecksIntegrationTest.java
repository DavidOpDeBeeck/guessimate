package app.dodb.guessimate.session.drivenadapter.deckview;

import app.dodb.guessimate.session.IntegrationTest;
import app.dodb.guessimate.session.api.query.FindDeckByNameQuery;
import app.dodb.guessimate.session.api.query.FindDefaultDeckQuery;
import app.dodb.guessimate.session.port.DeckQueryRepository;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class DecksIntegrationTest {

    @Inject
    private DeckQueryRepository decks;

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
