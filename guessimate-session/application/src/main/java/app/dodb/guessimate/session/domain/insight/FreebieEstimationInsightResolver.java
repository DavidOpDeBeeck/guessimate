package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimate;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.FREEBIE;
import static java.util.Collections.emptyList;

public class FreebieEstimationInsightResolver implements EstimationInsightResolver {

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        var lowestCard = new Estimate(current.getDeck().cards().getFirst());

        return current.isAgreement() && current.getEstimates().getFirst().equals(lowestCard)
            ? List.of(FREEBIE)
            : emptyList();
    }
}
