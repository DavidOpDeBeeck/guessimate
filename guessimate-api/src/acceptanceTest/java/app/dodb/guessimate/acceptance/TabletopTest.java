package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.acceptance.Drawing.assertIsDrawing;
import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

@AcceptanceTest
class TabletopTest {

    @ParameterizedTest
    @MethodSource("drawings")
    void getDrawing_isADrawing(String address, App app) {
        assertIsDrawing(app.get(address));
    }

    static Stream<String> drawings(App app) {
        var tabletops = app.get("/tabletops").body();
        return Stream.of("$..light", "$..dark").flatMap(path -> JsonPath.<List<String>>read(tabletops, path).stream());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/tabletops/unknown/surface-dark.svg", "/tabletops/plain/unknown.svg", "/tabletops/felt/surface-light.svg"})
    void getDrawing_unknown_isNotFound(String path, App app) {
        assertThat(app.get(path).statusCode()).isEqualTo(404);
    }

    @ParameterizedTest
    @MethodSource
    void getTabletops_oneOfThem_hasTheFormatThePageNeeds(String id, String tabletop, App app) {
        var found = JsonPath.read(app.get("/tabletops").body(), "$[?(@.id == '%s')]".formatted(id)).toString();

        assertSame("[%s]".formatted(tabletop), found, STRICT);
    }

    static Stream<Arguments> getTabletops_oneOfThem_hasTheFormatThePageNeeds() {
        return Stream.of(
            arguments("plain", """
                {
                  "id": "plain",
                  "name": "Plain",
                  "surface": {"type": "DAY_AND_NIGHT", "light": "/tabletops/plain/surface-light.svg?v=<version>", "dark": "/tabletops/plain/surface-dark.svg?v=<version>"},
                  "placemat": {"type": "NONE"},
                  "overlay": {"type": "NONE"},
                  "animations": {"ambient": [], "cardLanded": {"type": "NONE"}, "consensus": {"type": "NONE"}}
                }"""),
            arguments("oak", """
                {
                  "id": "oak",
                  "name": "Oak",
                  "surface": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/surface-light.svg?v=<version>", "dark": "/tabletops/oak/surface-dark.svg?v=<version>"},
                  "placemat": {"type": "LAID", "drawing": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/placemat-light.svg?v=<version>", "dark": "/tabletops/oak/placemat-dark.svg?v=<version>"}, "outline": "M4 -4H96a8 8 0 0 1 8 8V136a8 8 0 0 1 -8 8H4a8 8 0 0 1 -8 -8V4a8 8 0 0 1 8 -8z", "text": "LIGHT"},
                  "overlay": {"type": "SHOWN", "drawing": {"type": "DAY_AND_NIGHT", "light": "/tabletops/oak/overlay-light.svg?v=<version>", "dark": "/tabletops/oak/overlay-dark.svg?v=<version>"}},
                  "animations": {"ambient": ["window-light", "autumn-leaf"], "cardLanded": {"type": "PLAYING", "name": "dust"}, "consensus": {"type": "PLAYING", "name": "window-light-wide"}}
                }"""),
            arguments("felt", """
                {
                  "id": "felt",
                  "name": "Felt",
                  "surface": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/surface-dark.svg?v=<version>"},
                  "placemat": {"type": "LAID", "drawing": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/placemat-dark.svg?v=<version>"}, "outline": "M14 -6.5H86a20.5 20.5 0 0 1 20.5 20.5V126a20.5 20.5 0 0 1 -20.5 20.5H14a20.5 20.5 0 0 1 -20.5 -20.5V14a20.5 20.5 0 0 1 20.5 -20.5z", "text": "LIKE_THE_TABLE"},
                  "overlay": {"type": "SHOWN", "drawing": {"type": "ALWAYS_DARK", "dark": "/tabletops/felt/overlay-dark.svg?v=<version>"}},
                  "animations": {"ambient": ["lone-ball", "balls-collide"], "cardLanded": {"type": "NONE"}, "consensus": {"type": "PLAYING", "name": "billiards"}}
                }""")
        );
    }
}
