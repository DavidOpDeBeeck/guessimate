package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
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
        "/sessions/unknown", "/sessions/unknown/estimations", "/sessions/unknown/estimations/unknown",
        "/card-backs/unknown.svg", "/tabletops/unknown/surface-light.svg", "/tabletops/plain/unknown.svg"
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
    void getTabletops_givesThemInOrder(App app) {
        assertThat(JsonPath.<List<String>>read(app.get("/tabletops").body(), "$[*].id")).containsExactly("plain", "linen", "oak", "pond", "felt");
    }

    @ParameterizedTest
    @MethodSource
    void getTabletops_oneOfThem_hasEverythingThePageNeeds(String id, String tabletop, App app) {
        var found = JsonPath.read(app.get("/tabletops").body(), "$[?(@.id == '%s')]".formatted(id)).toString();

        assertSame("[%s]".formatted(tabletop), found, STRICT);
    }

    static Stream<Arguments> getTabletops_oneOfThem_hasEverythingThePageNeeds() {
        return Stream.of(
            arguments("plain", """
                {
                  "id": "plain",
                  "name": "Plain",
                  "surface": {"type": "DAY_AND_NIGHT", "light": "/tabletops/plain/surface-light.svg", "dark": "/tabletops/plain/surface-dark.svg"},
                  "placemat": {"type": "NONE"},
                  "overlay": {"type": "NONE"},
                  "animations": {"ambient": [], "cardLanded": {"type": "NONE"}, "consensus": {"type": "NONE"}}
                }"""),
            arguments("oak", """
                {
                  "id": "oak",
                  "name": "Oak",
                  "surface": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/surface-light.svg", "dark": "/tabletops/oak/surface-dark.svg"},
                  "placemat": {"type": "LAID", "drawing": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/placemat-light.svg", "dark": "/tabletops/oak/placemat-dark.svg"}, "outline": "M4 -4H96a8 8 0 0 1 8 8V136a8 8 0 0 1 -8 8H4a8 8 0 0 1 -8 -8V4a8 8 0 0 1 8 -8z", "text": "LIGHT"},
                  "overlay": {"type": "SHOWN", "drawing": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/overlay-light.svg", "dark": "/tabletops/oak/overlay-dark.svg"}},
                  "animations": {"ambient": ["window-light", "autumn-leaf"], "cardLanded": {"type": "PLAYING", "name": "dust"}, "consensus": {"type": "PLAYING", "name": "window-light-wide"}}
                }"""),
            arguments("felt", """
                {
                  "id": "felt",
                  "name": "Felt",
                  "surface": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/surface-dark.svg"},
                  "placemat": {"type": "LAID", "drawing": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/placemat-dark.svg"}, "outline": "M14 -6.5H86a20.5 20.5 0 0 1 20.5 20.5V126a20.5 20.5 0 0 1 -20.5 20.5H14a20.5 20.5 0 0 1 -20.5 -20.5V14a20.5 20.5 0 0 1 20.5 -20.5z", "text": "LIKE_THE_TABLE"},
                  "overlay": {"type": "SHOWN", "drawing": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/overlay-dark.svg"}},
                  "animations": {"ambient": ["lone-ball", "balls-collide"], "cardLanded": {"type": "NONE"}, "consensus": {"type": "PLAYING", "name": "billiards"}}
                }""")
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"/card-backs/koi.svg", "/tabletops/oak/overlay-dark.svg"})
    void getDrawing_isAnSvgTheBrowserKeepsForADay(String path, App app) {
        var response = app.get(path);

        assertThat(response.body()).startsWith("<svg");
        assertThat(response.headers().firstValue("Content-Type")).contains("image/svg+xml;charset=UTF-8");
        assertThat(response.headers().firstValue("Cache-Control")).contains("max-age=86400");
    }
}
