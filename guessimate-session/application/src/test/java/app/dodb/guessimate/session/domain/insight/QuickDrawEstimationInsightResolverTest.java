package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.domain.Estimate;
import app.dodb.guessimate.session.domain.Estimation;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;
import java.util.stream.Stream;

import static app.dodb.guessimate.session.api.EstimationInsight.QUICK_DRAW;
import static app.dodb.guessimate.session.domain.SessionTestConstants.modifiedFibonacci;
import static app.dodb.guessimate.session.domain.SessionTestConstants.randomEstimationId;
import static java.time.Duration.ofMillis;
import static java.time.Duration.ofSeconds;
import static org.assertj.core.api.Assertions.assertThat;

class QuickDrawEstimationInsightResolverTest {

    private final EstimationInsightResolver resolver = new QuickDrawEstimationInsightResolver(3, ofSeconds(3));

    @Test
    void whenEveryoneVotedWithinThreeSeconds() {
        var insights = resolver.resolve(aRound(new Turnout.Everyone(ofSeconds(3)), "3", "5", "8"), Set.of());

        assertThat(insights).containsExactly(QUICK_DRAW);
    }

    @Test
    void whenItTookLonger_isEmpty() {
        var insights = resolver.resolve(aRound(new Turnout.Everyone(ofMillis(3001)), "3", "5", "8"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenNotEveryoneVoted_isEmpty() {
        var insights = resolver.resolve(aRound(new Turnout.NotEveryone(), "3", "5", "8"), Set.of());

        assertThat(insights).isEmpty();
    }

    @Test
    void whenTooFewVotes_isEmpty() {
        var insights = resolver.resolve(aRound(new Turnout.Everyone(ofSeconds(1)), "3", "5"), Set.of());

        assertThat(insights).isEmpty();
    }

    private static Estimation aRound(Turnout turnout, String... votes) {
        return new Estimation(randomEstimationId(), Instant.now(), Stream.of(votes).map(Estimate::new).toList(), modifiedFibonacci(), turnout);
    }
}
