package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.smd.test.SMDTestExtension;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.SERVER;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.anna;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ben;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.revealed;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.EVERYONE_AT_ONCE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_EVERYONE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class TryCompleteEstimationCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private SMDTestExtension smd;

    @Test
    void tryCompleteEstimationCommand_countdownIsOver_reveals() {
        stubAddingRoundToSession(List.of(FIVE), EVERYONE_AT_ONCE);

        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, new RevealScheduledEvent(SESSION, NOON))
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectEvents(ANNA_REVEALED_FIVE);
    }

    @Test
    void tryCompleteEstimationCommand_countdownStillRunsAfterTheTimer_waits() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, timerEndsAt(NOON.minusSeconds(1)), ANNA_VOTED_FIVE, REVEAL_SCHEDULED)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectNoEvents();
    }

    @Test
    void tryCompleteEstimationCommand_timerIsOver_revealsWhoVoted() {
        stubAddingRoundToSession(List.of(FIVE), NOT_EVERYONE);

        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, timerEndsAt(NOON), ANNA_VOTED_FIVE)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectEvents(revealed(anna(new Vote.Voted(FIVE, NOON)), ben(new Vote.NotVoted())));
    }

    @Test
    void tryCompleteEstimationCommand_timerIsOverAndEveryoneVoted_revealsOnce() {
        stubAddingRoundToSession(List.of(FIVE), EVERYONE_AT_ONCE);

        fixture.given(ANNA_JOINED, ANNA_PLAYS, timerEndsAt(NOON.minusSeconds(1)), ANNA_VOTED_FIVE)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectEvents(ANNA_REVEALED_FIVE);
    }

    @Test
    void tryCompleteEstimationCommand_timerIsOverWithoutVotes_stopsTheTimer() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, timerEndsAt(NOON.minusSeconds(1)))
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectEvents(new RoundTimerSetEvent(SESSION, new RoundTimer.Off()));
    }

    @Test
    void tryCompleteEstimationCommand_timerStillRuns_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, timerEndsAt(NOON.plusSeconds(1)), ANNA_VOTED_FIVE)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectNoEvents();
    }

    @Test
    void tryCompleteEstimationCommand_everyoneVotedWithoutAutoReveal_isIgnored() {
        fixture.given(new AutoRevealDisabledEvent(SESSION), ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectNoEvents();
    }

    @Test
    void tryCompleteEstimationCommand_nobodyVoted_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(SERVER, new TryCompleteEstimationCommand(SESSION))
            .expectNoEvents();
    }

    private void stubAddingRoundToSession(List<String> votes, Turnout turnout) {
        smd.stubCommand(new AddEstimationCommand(SESSION, FIBONACCI, votes, turnout), ROUND_1);
    }

    private static LobbyEvent timerEndsAt(Instant moment) {
        return new EstimationStartedEvent(SESSION, new RoundTimer.Running(moment));
    }
}
