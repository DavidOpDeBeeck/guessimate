package app.dodb.guessimate.session.api;

import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static java.util.Collections.emptyMap;
import static java.util.Collections.emptySet;

public class SessionApiTestConstants {

    public static final Instant NOON = Instant.parse("2026-01-01T12:00:00Z");
    public static final String SESSION = "session";
    public static final String ROUND_1 = "round-1";
    public static final String ROUND_2 = "round-2";

    public static final String THREE = "3";
    public static final String FIVE = "5";
    public static final String NOT_IN_DECK = "100";
    public static final DeckTO FIBONACCI = new DeckTO("Modified Fibonacci", List.of("0", "0.5", "1", "2", "3", "5", "8", "13"));
    public static final DeckTO T_SHIRT = new DeckTO("T-shirt", List.of("XS", "S", "M", "L", "XL", "XXL"));

    public static final Turnout EVERYONE_AT_ONCE = new Turnout.Everyone(Duration.ZERO);
    public static final Turnout NOT_EVERYONE = new Turnout.NotEveryone();

    public static final SessionEvent SESSION_CREATED = new SessionCreatedEvent(SESSION);

    public static EstimationAddedEvent roundAdded(String round, Instant at, String... votes) {
        return new EstimationAddedEvent(SESSION, round, at, FIBONACCI, List.of(votes), NOT_EVERYONE, Set.of());
    }

    public static final String SESSION_ID_VALUE = "session-id";
    public static final String ANOTHER_SESSION_ID_VALUE = "another-session-id";
    public static final String NON_EXISTENT_SESSION_ID_VALUE = "non-existent-session-id";
    public static final String ESTIMATION_ID_VALUE = "estimation-id";
    public static final String ESTIMATE_VALUE = "1";
    public static final String ANOTHER_ESTIMATE_VALUE = "2";
    public static final String ESTIMATE_NOT_IN_DECK_VALUE = "3";

    public static final String DECK_NAME = "deck";
    public static final String ANOTHER_DECK_NAME = "another-deck";
    public static final String NON_EXISTENT_DECK_NAME_VALUE = "non-existent-deck";

    public static EstimationTO anEstimationTO() {
        return new EstimationTO(ESTIMATION_ID_VALUE, Instant.now(), aDeckTO(), List.of(ESTIMATE_VALUE, ANOTHER_ESTIMATE_VALUE), new Turnout.NotEveryone(), emptySet(), 0, emptyMap());
    }

    public static DeckTO aDeckTO() {
        return new DeckTO(DECK_NAME, List.of("1", "2"));
    }

    public static DeckTO anotherDeckTO() {
        return new DeckTO(ANOTHER_DECK_NAME, List.of("S", "M", "L"));
    }
}
