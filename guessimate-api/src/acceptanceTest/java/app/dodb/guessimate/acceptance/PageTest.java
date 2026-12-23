package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

@AcceptanceTest
class PageTest {

    @Test
    void openTable_canBeFoundAgain(App app) {
        var table = app.openTable();

        assertThat(table).matches("([A-Za-z]+-){2,}[A-Za-z]+");
        assertSame("""
            {"sessionId": "%s"}""".formatted(table), app.get("/sessions/" + table).body(), STRICT);
        assertSame("[]", app.get("/sessions/" + table + "/estimations").body(), STRICT);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "/sessions/unknown", "/sessions/unknown/estimations", "/sessions/unknown/estimations/unknown", "/card-backs/unknown.svg"
    })
    void get_unknown_isNotFound(String path, App app) {
        assertThat(app.get(path).statusCode()).isEqualTo(404);
    }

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

    @Test
    void getCardBacks_givesThemInOrder(App app) {
        assertSame("""
            [
              {"id": "classic", "name": "Classic"},
              {"id": "blue", "name": "Blue"},
              {"id": "green", "name": "Green"},
              {"id": "yellow", "name": "Yellow"},
              {"id": "holo", "name": "Holo"},
              {"id": "prism", "name": "Prism"},
              {"id": "terrazzo", "name": "Terrazzo"},
              {"id": "azulejo", "name": "Azulejo"},
              {"id": "koi", "name": "Koi"},
              {"id": "turtle", "name": "Turtle"},
              {"id": "blossom", "name": "Blossom"},
              {"id": "wheat-field", "name": "Wheat field"},
              {"id": "starry-night", "name": "Starry night"}
            ]""", app.get("/card-backs").body(), STRICT);
    }

    @Test
    void getCardBack_isAnSvgTheBrowserKeepsForADay(App app) {
        var response = app.get("/card-backs/koi.svg");

        assertThat(response.body()).startsWith("<svg");
        assertThat(response.headers().firstValue("Content-Type")).contains("image/svg+xml;charset=UTF-8");
        assertThat(response.headers().firstValue("Cache-Control")).contains("max-age=86400");
    }
}
