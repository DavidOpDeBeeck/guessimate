package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.FREQUENT_REVOTE;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static java.time.Duration.ofMinutes;
import static org.assertj.core.api.Assertions.assertThat;

class FrequentRevoteEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new FrequentRevoteEstimationInsightResolver();

    @Test
    void whenSameVotesAsRoundBefore() {
        var insights = resolver.resolve(aRound(NOW, "5", "8"), Set.of(aRound(NOW.minus(ofMinutes(5)), "5", "8")));

        assertThat(insights).containsExactly(FREQUENT_REVOTE);
    }

    @Test
    void whenSameVotesByOthersAsRoundBefore() {
        var insights = resolver.resolve(aRound(NOW, "5", "8", "8"), Set.of(aRound(NOW.minus(ofMinutes(5)), "8", "5", "8")));

        assertThat(insights).containsExactly(FREQUENT_REVOTE);
    }

    @Test
    void whenOnlyAnEarlierRoundHadSameVotes_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8"), Set.of(
            aRound(NOW.minus(ofMinutes(10)), "5", "8"),
            aRound(NOW.minus(ofMinutes(5)), "3", "13")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenSameCardsWithOtherCounts_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8", "8"), Set.of(aRound(NOW.minus(ofMinutes(5)), "5", "5", "8")));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNoRoundBefore_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8"), Set.of());

        assertThat(insights).isEmpty();
    }
}
