package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetTimerDurationCommand;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.FIVE_SECONDS;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.TEN_SECONDS;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static org.junit.jupiter.params.provider.Arguments.arguments;

@UseCaseTest
class SetTimerDurationCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @ParameterizedTest
    @MethodSource
    void setTimerDurationCommand_startsTheTimerForThisRound(TimerDuration duration, int seconds) {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetTimerDurationCommand(duration))
            .expectEvents(
                new TimerDurationSetEvent(SESSION, duration),
                new RoundTimerSetEvent(SESSION, new RoundTimer.Running(NOON.plusSeconds(seconds))));
    }

    static Stream<Arguments> setTimerDurationCommand_startsTheTimerForThisRound() {
        return Stream.of(
            arguments(FIVE_SECONDS, 5),
            arguments(TEN_SECONDS, 10),
            arguments(THIRTY_SECONDS, 30)
        );
    }

    @Test
    void setTimerDurationCommand_disabled_stopsTheTimer() {
        fixture.given(ANNA_JOINED, new TimerDurationSetEvent(SESSION, FIVE_SECONDS))
            .when(ANNA, new SetTimerDurationCommand(TimerDuration.DISABLED))
            .expectEvents(
                new TimerDurationSetEvent(SESSION, TimerDuration.DISABLED),
                new RoundTimerSetEvent(SESSION, new RoundTimer.Off()));
    }

    @Test
    void setTimerDurationCommand_afterTheReveal_waitsForTheNextRound() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetTimerDurationCommand(FIVE_SECONDS))
            .expectEvents(new TimerDurationSetEvent(SESSION, FIVE_SECONDS));
    }

    @Test
    void setTimerDurationCommand_same_isIgnored() {
        fixture.given(ANNA_JOINED, new TimerDurationSetEvent(SESSION, FIVE_SECONDS))
            .when(ANNA, new SetTimerDurationCommand(FIVE_SECONDS))
            .expectNoEvents();
    }
}
