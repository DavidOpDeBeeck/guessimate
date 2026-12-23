package app.dodb.guessimate.session.domain;

import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.EstimationRemovedEvent;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;
import app.dodb.guessimate.session.domain.deck.Deck;

import java.util.HashSet;
import java.util.Set;

import static java.util.Comparator.comparing;
import static java.util.Objects.requireNonNull;

public class SessionState {

    private final SessionId sessionId;
    private final Set<Estimation> estimations;

    public SessionState(SessionId sessionId, Set<Estimation> estimations) {
        this.sessionId = requireNonNull(sessionId);
        this.estimations = requireNonNull(estimations);
    }

    public void apply(SessionEvent event) {
        switch (event) {
            case SessionCreatedEvent _ -> {
            }
            case EstimationAddedEvent e -> add(e);
            case EstimationRemovedEvent e -> remove(new EstimationId(e.estimationId()));
        }
    }

    private void add(EstimationAddedEvent event) {
        var estimation = new Estimation(
            new EstimationId(event.estimationId()),
            event.timestamp(),
            event.estimates().stream()
                .map(Estimate::new)
                .toList(),
            Deck.from(event.deck()),
            event.turnout()
        );
        estimations.add(estimation);
    }

    private void remove(EstimationId estimationId) {
        estimations.removeIf(estimation -> estimation.getEstimationId().equals(estimationId));
    }

    public Set<Estimation> getEstimations() {
        return new HashSet<>(estimations);
    }

    public SessionId getSessionId() {
        return sessionId;
    }

    public Estimation findOldestEstimation() {
        return estimations.stream()
            .min(comparing(Estimation::getTimestamp))
            .orElseThrow();
    }
}
