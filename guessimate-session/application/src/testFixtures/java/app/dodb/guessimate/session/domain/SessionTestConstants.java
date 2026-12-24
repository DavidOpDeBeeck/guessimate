package app.dodb.guessimate.session.domain;

import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.domain.deck.Deck;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.ANOTHER_ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.DECK_NAME;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;

public class SessionTestConstants {

    public static final SessionId SESSION_ID = new SessionId(SESSION_ID_VALUE);
    public static final EstimationId ESTIMATION_ID = new EstimationId(ESTIMATION_ID_VALUE);

    public static EstimationId randomEstimationId() {
        return new EstimationId(UUID.randomUUID().toString());
    }

    public static Estimation anEstimation() {
        return new Estimation(ESTIMATION_ID, Instant.now(), List.of(anEstimate(), anotherEstimate()), aDeck(), new Turnout.NotEveryone());
    }

    public static Estimation aRound(Instant timestamp, String... votes) {
        return new Estimation(randomEstimationId(), timestamp, Stream.of(votes).map(Estimate::new).toList(), modifiedFibonacci(), new Turnout.NotEveryone());
    }

    public static Deck aDeck() {
        return new Deck(DECK_NAME, List.of("1", "2"));
    }

    public static Deck modifiedFibonacci() {
        return new Deck(
            "Modified Fibonacci",
            List.of("0", "0.5", "1", "2", "3", "5", "8", "13")
        );
    }

    public static Estimate anEstimate() {
        return new Estimate(ESTIMATE_VALUE);
    }

    public static Estimate anotherEstimate() {
        return new Estimate(ANOTHER_ESTIMATE_VALUE);
    }
}
