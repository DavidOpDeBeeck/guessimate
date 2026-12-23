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
class TabletopTest {

    @ParameterizedTest
    @ValueSource(strings = {"$..light", "$..dark"})
    void getTabletops_everyDrawing_isAnSvgTheBrowserKeepsForADay(String drawings, App app) {
        List<String> addresses = read(app, drawings);

        assertThat(addresses).isNotEmpty().allSatisfy(address -> {
            var response = app.get(address);

            assertThat(address).matches(".+\\.svg\\?v=[0-9a-f]{8}");
            assertThat(response.body()).startsWith("<svg");
            assertThat(response.headers().firstValue("Content-Type")).contains("image/svg+xml;charset=UTF-8");
            assertThat(response.headers().firstValue("Cache-Control")).contains("max-age=86400");
        });
    }

    @Test
    void getTabletops_everyTabletop_hasALightVersionOfAllDrawingsOrOfNone(App app) {
        List<String> ids = read(app, "$[*].id");

        assertThat(ids).allSatisfy(id -> {
            List<String> kinds = read(app, "$[?(@.id == '%s')]..[?(@.dark)].type".formatted(id));

            assertThat(kinds).isNotEmpty().containsOnly(kinds.getFirst());
        });
    }

    @Test
    void getTabletops_everyTabletopAfterTheFirst_hasAPlacematAndMoves(App app) {
        List<String> placemats = read(app, "$[1:].placemat.type");
        List<String> consensus = read(app, "$[1:].animations.consensus.type");
        List<List<String>> ambient = read(app, "$[1:].animations.ambient");

        assertThat(placemats).containsOnly("LAID");
        assertThat(consensus).containsOnly("PLAYING");
        assertThat(ambient).noneMatch(List::isEmpty);
    }

    @ParameterizedTest
    @MethodSource
    void getTabletops_oneOfThem_hasTheFormatThePageNeeds(String id, String tabletop, App app) {
        var found = read(app, "$[?(@.id == '%s')]".formatted(id)).toString();

        assertSame("[%s]".formatted(tabletop), found, STRICT);
    }

    static Stream<Arguments> getTabletops_oneOfThem_hasTheFormatThePageNeeds() {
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
    @ValueSource(strings = {"/tabletops/unknown/surface-dark.svg", "/tabletops/plain/unknown.svg", "/tabletops/felt/surface-light.svg"})
    void getDrawing_unknown_isNotFound(String path, App app) {
        assertThat(app.get(path).statusCode()).isEqualTo(404);
    }

    private static <T> List<T> read(App app, String path) {
        return JsonPath.read(app.get("/tabletops").body(), path);
    }
}
