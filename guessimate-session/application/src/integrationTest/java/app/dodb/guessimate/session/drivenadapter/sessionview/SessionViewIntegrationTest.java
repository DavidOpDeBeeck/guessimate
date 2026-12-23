package app.dodb.guessimate.session.drivenadapter.sessionview;

import app.dodb.guessimate.session.IntegrationTest;
import app.dodb.guessimate.session.api.EstimationTO;
import app.dodb.guessimate.session.api.SessionTO;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.EstimationRemovedEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;
import app.dodb.guessimate.session.api.query.FindEstimationByIdQuery;
import app.dodb.guessimate.session.api.query.FindEstimationsBySessionIdQuery;
import app.dodb.guessimate.session.api.query.FindSessionByIdQuery;
import app.dodb.guessimate.session.domain.Estimate;
import app.dodb.guessimate.session.domain.Estimation;
import app.dodb.guessimate.session.domain.EstimationId;
import app.dodb.guessimate.session.domain.Session;
import app.dodb.guessimate.session.domain.SessionId;
import app.dodb.guessimate.session.domain.SessionState;
import app.dodb.guessimate.session.domain.deck.Deck;
import app.dodb.guessimate.session.port.SessionQueryRepository;
import app.dodb.guessimate.session.port.SessionRepository;
import app.dodb.smd.api.event.EventPublisher;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

import static app.dodb.guessimate.session.api.EstimationInsight.NEIGHBOURS;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_EVERYONE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_2;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_CREATED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.roundAdded;
import static java.time.Duration.ofSeconds;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class SessionViewIntegrationTest {

    @Inject
    private EventPublisher eventPublisher;
    @Inject
    private EntityManager entityManager;
    @Inject
    private SessionQueryRepository sessions;
    @Inject
    private SessionRepository sessionRepository;

    @Test
    void publish_sessionCreatedEvent_addsASessionWithoutRounds() {
        publish(SESSION_CREATED);

        assertThat(sessions.find(new FindSessionByIdQuery(SESSION))).contains(new SessionTO(SESSION));
        assertThat(sessions.find(new FindEstimationsBySessionIdQuery(SESSION))).contains(Set.of());
    }

    @Test
    void publish_estimationAddedEvent_showsTheRound() {
        var turnout = new Turnout.Everyone(ofSeconds(2));

        publish(SESSION_CREATED, new EstimationAddedEvent(SESSION, ROUND_1, NOON, FIBONACCI, List.of(FIVE, THREE, FIVE), turnout, Set.of(NEIGHBOURS)));

        assertThat(sessions.find(new FindEstimationByIdQuery(SESSION, ROUND_1)))
            .contains(new EstimationTO(ROUND_1, NOON, FIBONACCI, List.of(FIVE, THREE, FIVE), turnout, Set.of("NEIGHBOURS"), 3, Map.of(FIVE, 2L, THREE, 1L)));
    }

    @Test
    void publish_twoEstimationAddedEvents_showsTheNewestRoundFirst() {
        publish(SESSION_CREATED, roundAdded(ROUND_1, NOON, FIVE), roundAdded(ROUND_2, NOON.plusSeconds(60), THREE));

        assertThat(sessions.find(new FindEstimationsBySessionIdQuery(SESSION)).orElseThrow())
            .extracting(EstimationTO::estimationId)
            .containsExactly(ROUND_2, ROUND_1);
    }

    @Test
    void publish_estimationRemovedEvent_takesTheRoundAway() {
        publish(SESSION_CREATED, roundAdded(ROUND_1, NOON, FIVE), roundAdded(ROUND_2, NOON.plusSeconds(60), THREE), new EstimationRemovedEvent(SESSION, ROUND_1));

        assertThat(sessions.find(new FindEstimationByIdQuery(SESSION, ROUND_1))).isEmpty();
        assertThat(sessions.find(new FindEstimationByIdQuery(SESSION, ROUND_2))).isPresent();
    }

    @Test
    void findBy_sessionWithARound_restoresIt() {
        publish(SESSION_CREATED, roundAdded(ROUND_1, NOON, FIVE, THREE));

        assertThat(sessionRepository.findBy(new SessionId(SESSION)).orElseThrow())
            .usingRecursiveComparison()
            .isEqualTo(new Session(new SessionState(new SessionId(SESSION), Set.of(
                new Estimation(new EstimationId(ROUND_1), NOON, List.of(new Estimate(FIVE), new Estimate(THREE)), Deck.from(FIBONACCI), NOT_EVERYONE)))));
    }

    @Test
    void find_unknownSession_isEmpty() {
        assertThat(sessions.find(new FindSessionByIdQuery(SESSION))).isEmpty();
        assertThat(sessions.find(new FindEstimationsBySessionIdQuery(SESSION))).isEmpty();
        assertThat(sessions.find(new FindEstimationByIdQuery(SESSION, ROUND_1))).isEmpty();
        assertThat(sessionRepository.findBy(new SessionId(SESSION))).isEmpty();
    }

    private void publish(SessionEvent... events) {
        Stream.of(events).forEach(eventPublisher::publish);
        entityManager.flush();
        entityManager.clear();
    }
}
