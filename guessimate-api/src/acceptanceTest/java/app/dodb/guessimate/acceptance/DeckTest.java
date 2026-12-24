package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

@AcceptanceTest
class DeckTest {

    @Test
    void getDecks_givesThemInOrder(App app) {
        assertSame("""
            [
              {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
              {"name": "Fibonacci", "cards": ["0", "1", "2", "3", "5", "8", "13", "21"]},
              {"name": "Powers of 2", "cards": ["0", "1", "2", "4", "8", "16", "32", "64"]},
              {"name": "T-shirt", "cards": ["XS", "S", "M", "L", "XL", "XXL"]},
              {"name": "Sequential", "cards": ["1", "2", "3", "4", "5", "6", "7", "8"]},
              {"name": "Risk Level", "cards": ["L", "M", "H"]}
            ]""", app.get("/decks").body(), STRICT);
    }
}
