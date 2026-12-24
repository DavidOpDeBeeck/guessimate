package app.dodb.guessimate.session.domain.insight;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.domain.Estimation;

import java.time.Duration;
import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.QUICK_DRAW;
import static java.util.Collections.emptyList;

public class QuickDrawEstimationInsightResolver implements EstimationInsightResolver {

    private final int minimumParticipants;
    private final Duration maximumVotingTime;

    public QuickDrawEstimationInsightResolver(int minimumParticipants, Duration maximumVotingTime) {
        this.minimumParticipants = minimumParticipants;
        this.maximumVotingTime = maximumVotingTime;
    }

    @Override
    public List<EstimationInsight> resolve(Estimation current, Set<Estimation> previous) {
        if (current.getEstimates().size() < minimumParticipants) {
            return emptyList();
        }
        return switch (current.getTurnout()) {
            case Turnout.Everyone(var votingTime) when votingTime.compareTo(maximumVotingTime) <= 0 -> List.of(QUICK_DRAW);
            case Turnout.Everyone _, Turnout.NotEveryone _ -> emptyList();
        };
    }
}
