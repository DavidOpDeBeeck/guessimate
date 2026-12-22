package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.FREEBIE;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static org.assertj.core.api.Assertions.assertThat;

class FreebieEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new FreebieEstimationInsightResolver();

    @Test
    void whenEveryonePickedLowestCard() {
        var insights = resolver.resolve(aRound(NOW, "0", "0"), Set.of());

        assertThat(insights).containsExactly(FREEBIE);
    }

    @Test
    void whenSomeonePickedAnotherCard_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "0", "0", "0.5"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenEveryonePickedAnotherCard_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "1", "1"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenOnlyOneVoted_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "0"), Set.of());

        assertThat(insights).isEmpty();
    }
}
