package app.dodb.guessimate.application;

import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.query.FindLobbyInfoForUserQuery;
import app.dodb.guessimate.session.api.command.CreateSessionCommand;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.event.EventMessage;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.event.Subject;
import app.dodb.smd.api.query.QueryGateway;
import app.dodb.smd.eventstore.EventStoreConfig;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@SpringBootTest(
    classes = GuessimateApplication.class,
    webEnvironment = RANDOM_PORT,
    properties = "smd.event-store.enabled=true"
)
class EventStoreAcceptanceTest {

    @Inject
    CommandGateway commandGateway;
    @Inject
    QueryGateway queryGateway;
    @Inject
    EventPublisher eventPublisher;
    @Inject
    EventStoreConfig eventStore;

    @Test
    void storesWhatHappened_withoutSignsOfLife() {
        var sessionId = commandGateway.send(new CreateSessionCommand());
        var configuration = queryGateway.send(new FindLobbyInfoForUserQuery(sessionId, "someone")).orElseThrow().configuration();
        var started = new EstimationStartedEvent(sessionId, new RoundTimer.Running(Instant.parse("2100-01-01T00:00:00Z")));
        eventPublisher.publish(started);
        eventPublisher.publish(new KeepAliveEvent(sessionId));

        assertThat(storedEventsOf(sessionId))
            .extracting(EventMessage::payload, EventMessage::subject)
            .containsExactlyInAnyOrder(
                tuple(new SessionCreatedEvent(sessionId), Optional.of(new Subject("session", sessionId))),
                tuple(new LobbyCreatedEvent(sessionId, configuration), Optional.of(new Subject("lobby", sessionId))),
                tuple(started, Optional.of(new Subject("lobby", sessionId))));
    }

    private List<EventMessage<?>> storedEventsOf(String sessionId) {
        var events = Stream.<EventMessage<?>>builder();
        try (var cursor = eventStore.getEventStorage().load(0, 1000)) {
            while (cursor.hasNext()) {
                events.add(eventStore.getEventSerializer().deserialize(cursor.next().serializedEvent()));
            }
        }
        return events.build()
            .filter(message -> message.subject().map(Subject::id).filter(sessionId::equals).isPresent())
            .toList();
    }
}
