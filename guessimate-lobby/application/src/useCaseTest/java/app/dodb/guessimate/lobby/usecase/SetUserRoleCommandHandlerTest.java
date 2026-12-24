package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetUserRoleCommand;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_WATCHES;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_CANCELLED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;

@UseCaseTest
class SetUserRoleCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setUserRoleCommand_estimator_takesASeat() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetUserRoleCommand(ESTIMATOR))
            .expectEvents(ANNA_PLAYS);
    }

    @Test
    void setUserRoleCommand_observer_watches() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetUserRoleCommand(OBSERVER))
            .expectEvents(ANNA_WATCHES);
    }

    @Test
    void setUserRoleCommand_estimatorWhileWatching_takesASeat() {
        fixture.given(ANNA_JOINED, ANNA_WATCHES)
            .when(ANNA, new SetUserRoleCommand(ESTIMATOR))
            .expectEvents(ANNA_PLAYS);
    }

    @Test
    void setUserRoleCommand_observerWithACardOnTheTable_takesItBackFirst() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(ANNA, new SetUserRoleCommand(OBSERVER))
            .expectEvents(ANNA_TOOK_THE_CARD_BACK, ANNA_WATCHES);
    }

    @Test
    void setUserRoleCommand_observerAfterTheReveal_leavesTheRevealedCard() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetUserRoleCommand(OBSERVER))
            .expectEvents(ANNA_WATCHES);
    }

    @Test
    void setUserRoleCommand_estimatorDuringTheCountdown_cancelsTheReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, BEN_JOINED, REVEAL_SCHEDULED)
            .when(BEN, new SetUserRoleCommand(ESTIMATOR))
            .expectEvents(BEN_PLAYS, REVEAL_CANCELLED);
    }

    @Test
    void setUserRoleCommand_alreadyEstimator_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new SetUserRoleCommand(ESTIMATOR))
            .expectNoEvents();
    }

    @Test
    void setUserRoleCommand_alreadyObserver_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_WATCHES)
            .when(ANNA, new SetUserRoleCommand(OBSERVER))
            .expectNoEvents();
    }
}
