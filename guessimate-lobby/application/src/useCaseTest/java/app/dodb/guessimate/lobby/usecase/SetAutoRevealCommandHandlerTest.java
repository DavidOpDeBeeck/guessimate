package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetAutoRevealCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_CANCELLED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetAutoRevealCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setAutoRevealCommand_off_turnsItOff() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetAutoRevealCommand(false))
            .expectEvents(new AutoRevealDisabledEvent(SESSION));
    }

    @Test
    void setAutoRevealCommand_on_turnsItOnAgain() {
        fixture.given(ANNA_JOINED, new AutoRevealDisabledEvent(SESSION))
            .when(ANNA, new SetAutoRevealCommand(true))
            .expectEvents(new AutoRevealEnabledEvent(SESSION));
    }

    @Test
    void setAutoRevealCommand_alreadyOn_isIgnored() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetAutoRevealCommand(true))
            .expectNoEvents();
    }

    @Test
    void setAutoRevealCommand_alreadyOff_isIgnored() {
        fixture.given(ANNA_JOINED, new AutoRevealDisabledEvent(SESSION))
            .when(ANNA, new SetAutoRevealCommand(false))
            .expectNoEvents();
    }

    @Test
    void setAutoRevealCommand_offDuringTheCountdown_cancelsTheReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, REVEAL_SCHEDULED)
            .when(ANNA, new SetAutoRevealCommand(false))
            .expectEvents(new AutoRevealDisabledEvent(SESSION), REVEAL_CANCELLED);
    }

    @Test
    void setAutoRevealCommand_onAfterEveryoneVoted_schedulesTheReveal() {
        fixture.given(new AutoRevealDisabledEvent(SESSION), ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE)
            .when(ANNA, new SetAutoRevealCommand(true))
            .expectEvents(new AutoRevealEnabledEvent(SESSION), REVEAL_SCHEDULED);
    }
}
