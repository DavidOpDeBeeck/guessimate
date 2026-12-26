package app.dodb.guessimate.application.eventstore;

import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.WebSocketEvent;
import app.dodb.guessimate.session.api.deck.DeckTO;
import app.dodb.guessimate.session.api.event.SessionEvent;
import app.dodb.smd.api.event.EventMessage;
import app.dodb.smd.api.metadata.Metadata;
import app.dodb.smd.serialization.SerializedEvent;
import app.dodb.smd.serialization.jackson.JacksonEventSerializer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;

class EventStoreConfigurationTest {

    private static final Set<String> NOT_STORED = Set.of("KeepAliveEvent", "LobbyInfoSetEvent");

    @ParameterizedTest
    @MethodSource
    void events_everyStoredEvent_hasAName(Class<?> event) {
        assertThat(EventStoreConfiguration.EVENTS.values()).anyMatch(event::equals);
    }

    @Test
    void lobbyCreatedV1ToV2_waitingSinceBeforeThereWasARandomTable_keepsItsTable() {
        var configuration = new EventStoreConfiguration();
        var serializer = new JacksonEventSerializer(JsonMapper.builder().findAndAddModules().build(), configuration.eventTypeResolver(), List.of(configuration.lobbyCreatedV1ToV2()));
        var expected = new LobbyCreatedEvent("table", new LobbyConfiguration(
            new DeckTO("Risk Level", List.of("L", "M", "H")), new TabletopChoice.One("oak"), true, AutoJoin.DISABLED, TimerDuration.DISABLED, true, true));
        var now = serializer.serialize(EventMessage.from(expected, Metadata.at(Instant.EPOCH)));
        var before = new SerializedEvent(now.messageId(), now.subject(), "lobby.created.v1", """
            {
              "sessionId": "table",
              "configuration": {
                "deck": {"name": "Risk Level", "cards": ["L", "M", "H"]},
                "tabletop": "oak",
                "autoReveal": true,
                "autoJoin": "DISABLED",
                "timerDuration": "DISABLED",
                "reactionsEnabled": true,
                "trickThrows": true
              }
            }""".getBytes(UTF_8), now.serializedMetadata(), now.createdAt());

        assertThat(serializer.deserialize(before).payload()).isEqualTo(expected);
    }

    static Stream<Class<?>> events_everyStoredEvent_hasAName() {
        return Stream.of(SessionEvent.class, LobbyEvent.class, WebSocketEvent.class)
            .flatMap(type -> Stream.of(type.getPermittedSubclasses()))
            .distinct()
            .filter(event -> !NOT_STORED.contains(event.getSimpleName()));
    }
}
