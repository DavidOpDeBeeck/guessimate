package app.dodb.guessimate.lobby.application;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.Player;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.api.tabletop.AnimationTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.OverlayTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import app.dodb.guessimate.session.api.deck.DeckTO;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.event.Emoji.HEART;
import static app.dodb.guessimate.lobby.api.tabletop.PlacematText.LIGHT;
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
            arguments(Actor.class, new Actor.Person("ann"), "{\"type\":\"PERSON\",\"userId\":\"ann\"}"),
            arguments(Actor.class, new Actor.Server(), "{\"type\":\"SERVER\"}"),
            arguments(Countdown.class, new Countdown.NotStarted(), "{\"type\":\"NOT_STARTED\"}"),
            arguments(Countdown.class, new Countdown.Running(NOON), "{\"type\":\"RUNNING\",\"revealAt\":\"2026-01-01T12:00:00Z\"}"),
            arguments(Reaction.class, new Reaction.None(), "{\"type\":\"NONE\"}"),
            arguments(Reaction.class, new Reaction.Given(HEART), "{\"type\":\"GIVEN\",\"emoji\":\"HEART\"}"),
            arguments(Round.class, Round.fresh(), "{\"type\":\"VOTING\",\"timer\":{\"type\":\"OFF\"},\"countdown\":{\"type\":\"NOT_STARTED\"}}"),
            arguments(Round.class, new Round.Revealed("estimation", new DeckTO("Risk", List.of("L", "H")), List.of(new Player("ann", "Ann", "koi", new Vote.NotVoted()))),
                "{\"type\":\"REVEALED\",\"estimationId\":\"estimation\",\"deck\":{\"name\":\"Risk\",\"cards\":[\"L\",\"H\"]},"
                    + "\"players\":[{\"userId\":\"ann\",\"username\":\"Ann\",\"cardBack\":\"koi\",\"vote\":{\"type\":\"NOT_VOTED\"}}]}"),
            arguments(RoundTimer.class, new RoundTimer.Off(), "{\"type\":\"OFF\"}"),
            arguments(RoundTimer.class, new RoundTimer.Running(NOON), "{\"type\":\"RUNNING\",\"expiresAt\":\"2026-01-01T12:00:00Z\"}"),
            arguments(Seat.class, new Seat.Undecided(), "{\"type\":\"UNDECIDED\"}"),
            arguments(Seat.class, new Seat.Watching(), "{\"type\":\"WATCHING\"}"),
            arguments(Seat.class, new Seat.Playing(new Vote.NotVoted()), "{\"type\":\"PLAYING\",\"vote\":{\"type\":\"NOT_VOTED\"}}"),
            arguments(Vote.class, new Vote.Voted("5", NOON), "{\"type\":\"VOTED\",\"estimate\":\"5\",\"votedAt\":\"2026-01-01T12:00:00Z\"}"),
            arguments(AnimationTO.class, new AnimationTO.None(), "{\"type\":\"NONE\"}"),
            arguments(AnimationTO.class, new AnimationTO.Playing("koi"), "{\"type\":\"PLAYING\",\"name\":\"koi\"}"),
            arguments(DrawingTO.class, new DrawingTO.DayAndNight("day", "night"), "{\"type\":\"DAY_AND_NIGHT\",\"light\":\"day\",\"dark\":\"night\"}"),
            arguments(DrawingTO.class, new DrawingTO.AlwaysDark("night"), "{\"type\":\"ALWAYS_DARK\",\"dark\":\"night\"}"),
            arguments(OverlayTO.class, new OverlayTO.None(), "{\"type\":\"NONE\"}"),
            arguments(OverlayTO.class, new OverlayTO.Shown(new DrawingTO.AlwaysDark("night")), "{\"type\":\"SHOWN\",\"drawing\":{\"type\":\"ALWAYS_DARK\",\"dark\":\"night\"}}"),
            arguments(PlacematTO.class, new PlacematTO.None(), "{\"type\":\"NONE\"}"),
            arguments(PlacematTO.class, new PlacematTO.Laid(new DrawingTO.AlwaysDark("night"), "M0", LIGHT), "{\"type\":\"LAID\",\"drawing\":{\"type\":\"ALWAYS_DARK\",\"dark\":\"night\"},\"outline\":\"M0\",\"text\":\"LIGHT\"}")
        );
    }
}
