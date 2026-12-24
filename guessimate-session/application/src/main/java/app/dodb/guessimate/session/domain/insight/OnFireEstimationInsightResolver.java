package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.ON_FIRE;
import static app.dodb.guessimate.session.domain.insight.EstimationInsightResolver.latest;
import static java.util.Collections.emptyList;

public class OnFireEstimationInsightResolver implements EstimationInsightResolver {

    private static final int AGREEMENTS_BEFORE = 4;

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        var before = latest(previous, AGREEMENTS_BEFORE);

        return current.isAgreement() && before.size() == AGREEMENTS_BEFORE && before.stream().allMatch(Estimation::isAgreement)
            ? List.of(ON_FIRE)
            : emptyList();
    }
}
