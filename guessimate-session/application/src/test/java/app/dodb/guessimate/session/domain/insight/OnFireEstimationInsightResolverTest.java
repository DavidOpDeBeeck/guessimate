package app.dodb.guessimate.session.domain.insight;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.ON_FIRE;
import static app.dodb.guessimate.session.domain.SessionTestConstants.aRound;
import static java.time.Duration.ofMinutes;
import static org.assertj.core.api.Assertions.assertThat;

class OnFireEstimationInsightResolverTest {

    private static final Instant NOW = Instant.now();

    private final EstimationInsightResolver resolver = new OnFireEstimationInsightResolver();

    @Test
    void whenFiveAgreementsInARow() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5", "5"),
            aRound(NOW.minus(ofMinutes(5)), "8", "8")
        ));

        assertThat(insights).containsExactly(ON_FIRE);
    }

    @Test
    void whenOnlyLatestRoundsAreAgreements() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofMinutes(25)), "1", "8"),
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5", "5"),
            aRound(NOW.minus(ofMinutes(5)), "8", "8")
        ));

        assertThat(insights).containsExactly(ON_FIRE);
    }

    @Test
    void whenFourAgreementsInARow_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5", "5")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenStreakWasBroken_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5", "8"),
            aRound(NOW.minus(ofMinutes(5)), "8", "8")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenSomeoneVotedAloneInBetween_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "3"), Set.of(
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5"),
            aRound(NOW.minus(ofMinutes(5)), "8", "8")
        ));

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNotEveryoneAgrees_isEmpty() {
        var insights = resolver.resolve(aRound(NOW, "3", "5"), Set.of(
            aRound(NOW.minus(ofMinutes(20)), "1", "1"),
            aRound(NOW.minus(ofMinutes(15)), "2", "2"),
            aRound(NOW.minus(ofMinutes(10)), "5", "5"),
            aRound(NOW.minus(ofMinutes(5)), "8", "8")
        ));

        assertThat(insights).isEmpty();
    }
}
