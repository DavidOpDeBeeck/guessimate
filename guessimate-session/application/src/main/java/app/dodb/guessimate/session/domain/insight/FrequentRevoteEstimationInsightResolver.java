package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.FREQUENT_REVOTE;
import static app.dodb.guessimate.session.domain.insight.EstimationInsightResolver.latest;
import static java.util.Collections.emptyList;

public class FrequentRevoteEstimationInsightResolver implements EstimationInsightResolver {

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        var currentVotes = current.votesByEstimate();
        var matchesPrevious = latest(previous, 1).stream()
            .anyMatch(last -> last.votesByEstimate().equals(currentVotes));

        return matchesPrevious ? List.of(FREQUENT_REVOTE) : emptyList();
    }
}
