package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.ClearEstimateCommand;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_CANCELLED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;

@UseCaseTest
class ClearEstimateCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void clearEstimateCommand_takesTheCardBack() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(ANNA, new ClearEstimateCommand())
            .expectEvents(ANNA_TOOK_THE_CARD_BACK);
    }

    @Test
    void clearEstimateCommand_withoutACardOnTheTable_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new ClearEstimateCommand())
            .expectNoEvents();
    }

    @Test
    void clearEstimateCommand_duringTheCountdown_cancelsTheReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, REVEAL_SCHEDULED)
            .when(ANNA, new ClearEstimateCommand())
            .expectEvents(ANNA_TOOK_THE_CARD_BACK, REVEAL_CANCELLED);
    }

    @Test
    void clearEstimateCommand_afterTheReveal_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new ClearEstimateCommand())
            .expectNoEvents();
    }
}
