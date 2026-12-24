package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.List;

import static app.dodb.guessimate.acceptance.Drawing.assertIsDrawing;
import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

@AcceptanceTest
class CardBackTest {

    @ParameterizedTest
    @MethodSource("cardBacks")
    void getCardBack_isADrawing(String cardBack, App app) {
        assertIsDrawing(app.get("/card-backs/" + cardBack + ".svg"));
    }

    static List<String> cardBacks(App app) {
        return JsonPath.read(app.get("/card-backs").body(), "$[*].id");
    }

    @Test
    void getCardBack_unknown_isNotFound(App app) {
        assertThat(app.get("/card-backs/unknown.svg").statusCode()).isEqualTo(404);
    }

    @Test
    void getCardBacks_oneOfThem_hasTheFormatThePageNeeds(App app) {
        var koi = JsonPath.read(app.get("/card-backs").body(), "$[?(@.id == 'koi')]").toString();

        assertSame("""
            [{"id": "koi", "name": "Koi"}]""", koi, STRICT);
    }
}
