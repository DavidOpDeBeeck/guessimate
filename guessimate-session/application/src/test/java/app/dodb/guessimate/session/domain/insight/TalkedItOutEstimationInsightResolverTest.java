package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.TALKED_IT_OUT;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static java.time.Duration.ofMinutes;
import static org.assertj.core.api.Assertions.assertThat;

class TalkedItOutEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new TalkedItOutEstimationInsightResolver(3, ofMinutes(30));

    @Test
    void whenEveryoneAgreesAfterRoundFarApart() {
        var insights = resolver.resolve(aRound(NOW, "5", "5"), Set.of(aRound(NOW.minus(ofMinutes(5)), "2", "8")));

        assertThat(insights).containsExactly(TALKED_IT_OUT);
    }

    @Test
    void whenRoundBeforeWasCloseTogether_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "5"), Set.of(aRound(NOW.minus(ofMinutes(5)), "3", "8")));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenOnlyAnEarlierRoundWasFarApart_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "5"), Set.of(
            aRound(NOW.minus(ofMinutes(10)), "2", "8"),
            aRound(NOW.minus(ofMinutes(5)), "5", "8")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenRoundBeforeWasLongAgo_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "5"), Set.of(aRound(NOW.minus(ofMinutes(31)), "2", "8")));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNoRoundBefore_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "5"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNotEveryoneAgrees_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8"), Set.of(aRound(NOW.minus(ofMinutes(5)), "2", "8")));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenOnlyOneVoted_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5"), Set.of(aRound(NOW.minus(ofMinutes(5)), "2", "8")));

        assertThat(insights).isEmpty();
    }
}
