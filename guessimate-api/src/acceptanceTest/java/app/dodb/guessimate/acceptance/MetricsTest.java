package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.acceptance.Connection.DEADLINE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

@AcceptanceTest
class MetricsTest {

    @Test
    void reveal_aRound_isCounted(App app, Game game, Person anna) {
        var before = completedRounds(app);

        game.given(anna.joins(), anna.takesASeat(), anna.throwsTheLastCard("5"), anna.reveals());

        await().atMost(DEADLINE).untilAsserted(() -> assertThat(completedRounds(app)).isGreaterThan(before));
    }

    private static int completedRounds(App app) {
        return JsonPath.read(app.get("/metrics").body(), "$.completedEstimations");
    }
}
