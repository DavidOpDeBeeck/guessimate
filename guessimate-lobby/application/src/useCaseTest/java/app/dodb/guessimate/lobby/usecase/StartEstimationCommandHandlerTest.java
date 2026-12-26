package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.StartEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RandomTabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.usecase.stubs.TabletopRepositoryStub;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LIKED_IT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.PLAIN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.POND;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.RANDOM_GAVE_OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ROUND_STARTED;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class StartEstimationCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private TabletopRepositoryStub tabletops;

    @Test
    void startEstimationCommand_beforeTheReveal_startsOver() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(BEN, new StartEstimationCommand())
            .expectEvents(ANNA_TOOK_THE_CARD_BACK, ROUND_STARTED);
    }

    @Test
    void startEstimationCommand_afterTheReveal_takesTheReactionsAway() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE, ANNA_LIKED_IT)
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(new ReactionClearedEvent(SESSION, ANNA.userId()), ROUND_STARTED);
    }

    @Test
    void startEstimationCommand_duringTheCountdown_startsWithoutIt() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, REVEAL_SCHEDULED)
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(ANNA_TOOK_THE_CARD_BACK, ROUND_STARTED);
    }

    @Test
    void startEstimationCommand_withATimerDuration_startsTheTimer() {
        fixture.given(ANNA_JOINED, new TimerDurationSetEvent(SESSION, THIRTY_SECONDS), new RoundTimerSetEvent(SESSION, new RoundTimer.Off()))
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(new EstimationStartedEvent(SESSION, new RoundTimer.Running(NOON.plusSeconds(30))));
    }

    @Test
    void startEstimationCommand_randomTable_getsAnother() {
        tabletops.stubShuffledIds(POND, PLAIN, OAK);

        fixture.given(ANNA_JOINED, RANDOM_GAVE_OAK)
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(new RandomTabletopSetEvent(SESSION, POND), ROUND_STARTED);
    }

    @Test
    void startEstimationCommand_randomTableAndTheSameComesFirst_takesTheNext() {
        tabletops.stubShuffledIds(OAK, PLAIN, POND);

        fixture.given(ANNA_JOINED, RANDOM_GAVE_OAK)
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(new RandomTabletopSetEvent(SESSION, PLAIN), ROUND_STARTED);
    }

    @Test
    void startEstimationCommand_tableChosenAfterRandom_keepsIt() {
        fixture.given(ANNA_JOINED, RANDOM_GAVE_OAK, new TabletopSetEvent(SESSION, OAK))
            .when(ANNA, new StartEstimationCommand())
            .expectEvents(ROUND_STARTED);
    }
}
