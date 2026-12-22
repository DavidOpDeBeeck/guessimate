package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.time.Duration;
import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.TALKED_IT_OUT;
import static app.dodb.guessimate.session.domain.insight.EstimationInsightResolver.latest;
import static java.util.Collections.emptyList;

public class TalkedItOutEstimationInsightResolver implements EstimationInsightResolver {

    private final int minimumSpreadSteps;
    private final Duration maximumPause;

    public TalkedItOutEstimationInsightResolver(int minimumSpreadSteps, Duration maximumPause) {
        this.minimumSpreadSteps = minimumSpreadSteps;
        this.maximumPause = maximumPause;
    }

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        if (!current.isAgreement()) {
            return emptyList();
        }

        var earliest = current.getTimestamp().minus(maximumPause);
        var wasFarApart = latest(previous, 1).stream()
            .anyMatch(last -> last.spread() >= minimumSpreadSteps && !last.getTimestamp().isBefore(earliest));

        return wasFarApart ? List.of(TALKED_IT_OUT) : emptyList();
    }
}
