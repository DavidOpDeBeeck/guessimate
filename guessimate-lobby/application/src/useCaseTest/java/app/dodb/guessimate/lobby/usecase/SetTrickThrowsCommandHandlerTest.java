package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetTrickThrowsCommand;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetTrickThrowsCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setTrickThrowsCommand_off_turnsItOff() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetTrickThrowsCommand(false))
            .expectEvents(new TrickThrowsDisabledEvent(SESSION));
    }

    @Test
    void setTrickThrowsCommand_on_turnsItOnAgain() {
        fixture.given(ANNA_JOINED, new TrickThrowsDisabledEvent(SESSION))
            .when(ANNA, new SetTrickThrowsCommand(true))
            .expectEvents(new TrickThrowsEnabledEvent(SESSION));
    }

    @Test
    void setTrickThrowsCommand_alreadyOn_isIgnored() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetTrickThrowsCommand(true))
            .expectNoEvents();
    }

    @Test
    void setTrickThrowsCommand_alreadyOff_isIgnored() {
        fixture.given(ANNA_JOINED, new TrickThrowsDisabledEvent(SESSION))
            .when(ANNA, new SetTrickThrowsCommand(false))
            .expectNoEvents();
    }
}
