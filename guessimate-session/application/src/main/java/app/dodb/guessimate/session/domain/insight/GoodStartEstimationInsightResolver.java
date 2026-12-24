package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.time.Duration;
import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.GOOD_START;
import static app.dodb.guessimate.session.domain.insight.EstimationInsightResolver.latest;
import static java.util.Collections.emptyList;

public class GoodStartEstimationInsightResolver implements EstimationInsightResolver {

    private final Duration minimumPause;

    public GoodStartEstimationInsightResolver(Duration minimumPause) {
        this.minimumPause = minimumPause;
    }

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        var pauseStart = current.getTimestamp().minus(minimumPause);
        var isFirst = latest(previous, 1).stream()
            .noneMatch(last -> last.getTimestamp().isAfter(pauseStart));

        return isFirst && current.isAgreement() ? List.of(GOOD_START) : emptyList();
    }
}
