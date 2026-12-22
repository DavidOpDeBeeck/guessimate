package app.dodb.guessimate.application.eventstore;

import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.WebSocketEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.Set;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class EventStoreConfigurationTest {

    private static final Set<String> NOT_STORED = Set.of("KeepAliveEvent", "LobbyInfoSetEvent");

    /**
     * Without a name, the first event of its kind fails as soon as it's published.
     */
    @ParameterizedTest
    @MethodSource("storedEvents")
    void everyStoredEventHasAName(Class<?> event) {
        assertThat(EventStoreConfiguration.EVENTS.values()).anyMatch(event::equals);
    }

    static Stream<Class<?>> storedEvents() {
        return Stream.of(SessionEvent.class, LobbyEvent.class, WebSocketEvent.class)
            .flatMap(type -> Stream.of(type.getPermittedSubclasses()))
            .distinct()
            .filter(event -> !NOT_STORED.contains(event.getSimpleName()));
    }
}
