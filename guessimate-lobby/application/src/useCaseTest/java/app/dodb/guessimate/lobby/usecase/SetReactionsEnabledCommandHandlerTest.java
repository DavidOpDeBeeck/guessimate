package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetReactionsEnabledCommand;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetReactionsEnabledCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setReactionsEnabledCommand_off_turnsItOff() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetReactionsEnabledCommand(false))
            .expectEvents(new ReactionsDisabledEvent(SESSION));
    }

    @Test
    void setReactionsEnabledCommand_on_turnsItOnAgain() {
        fixture.given(ANNA_JOINED, new ReactionsDisabledEvent(SESSION))
            .when(ANNA, new SetReactionsEnabledCommand(true))
            .expectEvents(new ReactionsEnabledEvent(SESSION));
    }

    @Test
    void setReactionsEnabledCommand_alreadyOn_isIgnored() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetReactionsEnabledCommand(true))
            .expectNoEvents();
    }

    @Test
    void setReactionsEnabledCommand_alreadyOff_isIgnored() {
        fixture.given(ANNA_JOINED, new ReactionsDisabledEvent(SESSION))
            .when(ANNA, new SetReactionsEnabledCommand(false))
            .expectNoEvents();
    }
}
