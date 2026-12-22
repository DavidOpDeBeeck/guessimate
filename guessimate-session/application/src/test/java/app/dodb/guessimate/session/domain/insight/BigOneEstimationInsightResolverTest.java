package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.BIG_ONE;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static org.assertj.core.api.Assertions.assertThat;

class BigOneEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new BigOneEstimationInsightResolver();

    @Test
    void whenEveryonePickedHighestCard() {
        var insights = resolver.resolve(aRound(NOW, "13", "13"), Set.of());

        assertThat(insights).containsExactly(BIG_ONE);
    }

    @Test
    void whenMoreThanHalfPickedHighestCard() {
        var insights = resolver.resolve(aRound(NOW, "5", "13", "13"), Set.of());

        assertThat(insights).containsExactly(BIG_ONE);
    }

    @Test
    void whenOnlyHalfPickedHighestCard_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8", "13", "13"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenMostPickedAnotherCard_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "8", "8", "13"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenOnlyOneVoted_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "13"), Set.of());

        assertThat(insights).isEmpty();
    }
}
