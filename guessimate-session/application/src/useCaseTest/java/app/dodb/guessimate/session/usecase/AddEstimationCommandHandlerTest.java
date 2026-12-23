package app.dodb.guessimate.session.usecase;

import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.EstimationRemovedEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static app.dodb.guessimate.session.api.EstimationInsight.ALL_UNIQUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.EVERYONE_AT_ONCE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_EVERYONE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_IN_DECK;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_CREATED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.roundAdded;
import static java.time.Duration.ofMinutes;
import static java.util.stream.IntStream.rangeClosed;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@UseCaseTest
class AddEstimationCommandHandlerTest {

    @Inject
    private SessionFixture fixture;

    @Test
    void addEstimationCommand_addsTheRoundToTheSession() {
        fixture.given(SESSION_CREATED)
            .when(NOON, new AddEstimationCommand(SESSION, FIBONACCI, List.of(THREE, FIVE), EVERYONE_AT_ONCE))
            .expectEvents(round -> List.of(
                new EstimationAddedEvent(SESSION, round, NOON, FIBONACCI, List.of(THREE, FIVE), EVERYONE_AT_ONCE, Set.of())));
    }

    @Test
    void addEstimationCommand_votesInAnyOrder_areSortedLikeTheDeck() {
        fixture.given(SESSION_CREATED)
            .when(NOON, revealed("13", "0.5", "5", "0"))
            .expectEvents(round -> List.of(
                new EstimationAddedEvent(SESSION, round, NOON, FIBONACCI, List.of("0", "0.5", "5", "13"), NOT_EVERYONE, Set.of(ALL_UNIQUE))));
    }

    @Test
    void addEstimationCommand_voteNotInDeck_isLeftOut() {
        fixture.given(SESSION_CREATED)
            .when(NOON, revealed(THREE, NOT_IN_DECK, FIVE))
            .expectEvents(round -> List.of(roundAdded(round, NOON, THREE, FIVE)));
    }

    @Test
    void addEstimationCommand_noVoteInDeck_isRefused() {
        fixture.given(SESSION_CREATED);

        assertThatThrownBy(() -> fixture.when(NOON, revealed(NOT_IN_DECK)))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("No valid estimates provided");
    }

    @Test
    void addEstimationCommand_unknownSession_isRefused() {
        assertThatThrownBy(() -> fixture.when(NOON, revealed(FIVE)))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("No session found with id: session");
    }

    @Test
    void addEstimationCommand_nineRoundsBefore_keepsThemAll() {
        fixture.given(roundsBeforeNoon(9))
            .when(NOON, revealed(THREE, FIVE))
            .expectEvents(round -> List.of(roundAdded(round, NOON, THREE, FIVE)));
    }

    @Test
    void addEstimationCommand_tenRoundsBefore_removesTheOldest() {
        fixture.given(roundsBeforeNoon(10))
            .when(NOON, revealed(THREE, FIVE))
            .expectEvents(round -> List.of(
                new EstimationRemovedEvent(SESSION, "10-minutes-ago"),
                roundAdded(round, NOON, THREE, FIVE)));
    }

    private static SessionEvent[] roundsBeforeNoon(int count) {
        return rangeClosed(1, count)
            .mapToObj(minutes -> roundAdded(minutes + "-minutes-ago", NOON.minus(ofMinutes(minutes)), "1", "2"))
            .toArray(SessionEvent[]::new);
    }

    private static AddEstimationCommand revealed(String... votes) {
        return new AddEstimationCommand(SESSION, FIBONACCI, List.of(votes), NOT_EVERYONE);
    }
}
