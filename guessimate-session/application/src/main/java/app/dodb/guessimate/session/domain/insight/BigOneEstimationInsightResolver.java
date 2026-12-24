package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimate;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.BIG_ONE;
import static java.util.Collections.emptyList;
import static java.util.Collections.frequency;

public class BigOneEstimationInsightResolver implements EstimationInsightResolver {

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        var votes = current.getEstimates();
        var highestCard = new Estimate(current.getDeck().cards().getLast());
        var votesOnHighest = frequency(votes, highestCard);

        return votes.size() > 1 && votesOnHighest * 2 > votes.size()
            ? List.of(BIG_ONE)
            : emptyList();
    }
}
