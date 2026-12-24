package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.NEIGHBOURS;
import static java.util.Collections.emptyList;

public class NeighboursEstimationInsightResolver implements EstimationInsightResolver {

    private final int minimumParticipants;

    public NeighboursEstimationInsightResolver(int minimumParticipants) {
        this.minimumParticipants = minimumParticipants;
    }

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        return current.getEstimates().size() >= minimumParticipants && current.spread() == 1
            ? List.of(NEIGHBOURS)
            : emptyList();
    }
}
