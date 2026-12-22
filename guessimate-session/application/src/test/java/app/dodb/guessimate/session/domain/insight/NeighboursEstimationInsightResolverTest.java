package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.NEIGHBOURS;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static org.assertj.core.api.Assertions.assertThat;

class NeighboursEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new NeighboursEstimationInsightResolver(3);

    @Test
    void whenAllVotesAreOnTwoCardsNextToEachOther() {
        var insights = resolver.resolve(aRound(NOW, "5", "5", "8"), Set.of());

        assertThat(insights).containsExactly(NEIGHBOURS);
    }

    @Test
    void whenThereIsACardBetween_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "3", "8"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenThreeCardsInARow_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "5", "8"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenEveryonePickedSameCard_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "5", "5"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenTooFewVotes_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "5", "8"), Set.of());

        assertThat(insights).isEmpty();
    }
}
