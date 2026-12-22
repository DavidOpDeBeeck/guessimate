package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.GOOD_START;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static java.time.Duration.ofHours;
import static org.assertj.core.api.Assertions.assertThat;

class GoodStartEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new GoodStartEstimationInsightResolver(ofHours(4));

    @Test
    void whenEveryoneAgreesInFirstRound() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of());

        assertThat(insights).containsExactly(GOOD_START);
    }

    @Test
    void whenEveryoneAgreesInFirstRoundAfterLongPause() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofHours(5)), "3", "5"),
            aRound(NOW.minus(ofHours(4)), "3", "3")
        ));

        assertThat(insights).containsExactly(GOOD_START);
    }

    @Test
    void whenLastRoundWasNotLongAgo_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofHours(5)), "3", "5"),
            aRound(NOW.minus(ofHours(3)), "3", "3")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNotEveryoneAgrees_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "5"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenOnlyOneVoted_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3"), Set.of());

        assertThat(insights).isEmpty();
    }
}
