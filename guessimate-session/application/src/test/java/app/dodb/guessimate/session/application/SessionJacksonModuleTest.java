package app.dodb.guessimate.session.application;

import app.dodb.guessimate.session.api.Turnout;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

class SessionJacksonModuleTest {

    private final JsonMapper mapper = JsonMapper.builder().findAndAddModules().build();

    @ParameterizedTest
    @MethodSource("values")
    void writesAndReadsWithItsType(Turnout turnout, String json) {
        assertThat(mapper.writeValueAsString(turnout)).isEqualTo(json);
        assertThat(mapper.readValue(json, Turnout.class)).isEqualTo(turnout);
    }

    static Stream<Arguments> values() {
        return Stream.of(
            arguments(new Turnout.Everyone(Duration.ofMillis(2500)), "{\"type\":\"EVERYONE\",\"votingTime\":\"PT2.5S\"}"),
            arguments(new Turnout.NotEveryone(), "{\"type\":\"NOT_EVERYONE\"}")
        );
    }
}
