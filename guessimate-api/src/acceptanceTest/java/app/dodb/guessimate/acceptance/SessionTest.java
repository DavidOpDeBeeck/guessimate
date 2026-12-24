package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.assertj.core.api.Assertions.assertThat;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

@AcceptanceTest
class SessionTest {

    @Test
    void openTable_canBeFoundAgain(App app) {
        var table = app.openTable();

        assertThat(table).matches("([A-Za-z]+-){2,}[A-Za-z]+");
        assertSame("""
            {"sessionId": "%s"}""".formatted(table), app.get("/sessions/" + table).body(), STRICT);
        assertSame("[]", app.get("/sessions/" + table + "/estimations").body(), STRICT);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/sessions/unknown", "/sessions/unknown/estimations", "/sessions/unknown/estimations/unknown"})
    void getSession_unknown_isNotFound(String path, App app) {
        assertThat(app.get(path).statusCode()).isEqualTo(404);
    }
}
