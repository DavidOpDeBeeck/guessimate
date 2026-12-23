package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.StartEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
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
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ROUND_STARTED;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class StartEstimationCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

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
}
