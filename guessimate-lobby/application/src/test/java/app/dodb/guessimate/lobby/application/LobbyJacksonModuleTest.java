package app.dodb.guessimate.lobby.application;

import app.dodb.guessimate.lobby.api.event.RoundTimer;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

class LobbyJacksonModuleTest {

    private static final Instant NOON = Instant.parse("2026-01-01T12:00:00Z");

    private final JsonMapper mapper = JsonMapper.builder().findAndAddModules().build();

    @ParameterizedTest
    @MethodSource("values")
    void writesAndReadsWithItsType(Class<?> type, Object value, String json) {
        assertThat(mapper.writeValueAsString(value)).isEqualTo(json);
        assertThat((Object) mapper.readValue(json, type)).isEqualTo(value);
    }

    static Stream<Arguments> values() {
        return Stream.of(
            arguments(RoundTimer.class, new RoundTimer.Off(), "{\"type\":\"OFF\"}"),
            arguments(RoundTimer.class, new RoundTimer.Running(NOON), "{\"type\":\"RUNNING\",\"expiresAt\":\"2026-01-01T12:00:00Z\"}")
        );
    }
}
