package app.dodb.guessimate.session.api.event;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.smd.api.event.SubjectId;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static java.util.Objects.requireNonNull;
import static java.util.function.Function.identity;
import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;

public record EstimationAddedEvent(@SubjectId("session") String sessionId,
                                   String estimationId,
                                   Instant timestamp,
                                   DeckTO deck,
                                   List<String> estimates,
                                   Turnout turnout,
                                   Set<EstimationInsight> insights) implements SessionEvent {

    public EstimationAddedEvent {
        requireNonNull(sessionId);
        requireNonNull(estimationId);
        requireNonNull(timestamp);
        requireNonNull(deck);
        estimates = List.copyOf(estimates);
        requireNonNull(turnout);
        insights = Set.copyOf(insights);
    }

    public int amountOfParticipants() {
        return estimates.size();
    }

    public Map<String, Long> votesByEstimate() {
        return estimates.stream()
            .collect(groupingBy(identity(), counting()));
    }
}
