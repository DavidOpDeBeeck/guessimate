package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.domain.Estimation;

import java.util.List;
import java.util.Set;

import static java.util.Comparator.comparing;

public interface EstimationInsightResolver {

    List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous);

    /**
     * The rounds just before this one, the latest first.
     */
    static List<Estimation> latest(Set<Estimation> previous, int count) {
        return previous.stream()
            .sorted(comparing(Estimation::getTimestamp).reversed())
            .limit(count)
            .toList();
    }
}
