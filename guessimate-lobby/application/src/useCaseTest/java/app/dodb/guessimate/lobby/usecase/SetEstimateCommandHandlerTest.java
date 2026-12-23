package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetEstimateCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_WATCHES;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_VOTED_THREE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.event.Trick.BOOMERANG;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_IN_DECK;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;

@UseCaseTest
class SetEstimateCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setEstimateCommand_othersStillThinking_putsTheCardOnTheTable() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE);
    }

    @Test
    void setEstimateCommand_lastVote_schedulesTheReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, BEN_VOTED_THREE)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE, REVEAL_SCHEDULED);
    }

    @Test
    void setEstimateCommand_lastVoteWithoutAutoReveal_waits() {
        fixture.given(new AutoRevealDisabledEvent(SESSION), ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE);
    }

    @Test
    void setEstimateCommand_anotherCardDuringTheCountdown_startsItAgain() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, new EstimateSetEvent(SESSION, ANNA.userId(), THREE, GLIDE, NOON.minusMillis(600)), new RevealScheduledEvent(SESSION, NOON.plusMillis(400)))
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE, REVEAL_SCHEDULED);
    }

    @Test
    void setEstimateCommand_trick_isPassedOn() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS)
            .when(ANNA, new SetEstimateCommand(FIVE, BOOMERANG))
            .expectEvents(new EstimateSetEvent(SESSION, ANNA.userId(), FIVE, BOOMERANG, NOON));
    }

    @Test
    void setEstimateCommand_trickWhileTheyAreOff_glides() {
        fixture.given(new TrickThrowsDisabledEvent(SESSION), ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS)
            .when(ANNA, new SetEstimateCommand(FIVE, BOOMERANG))
            .expectEvents(ANNA_VOTED_FIVE);
    }

    @Test
    void setEstimateCommand_afterTakingTheCardBack_putsItOnTheTableAgain() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE, ANNA_TOOK_THE_CARD_BACK)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE);
    }

    @Test
    void setEstimateCommand_afterTheTimerStoppedWithoutVotes_doesNotReveal() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, timerEndsAt(NOON.minusSeconds(1)), new RoundTimerSetEvent(SESSION, new RoundTimer.Off()))
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectEvents(ANNA_VOTED_FIVE);
    }

    @Test
    void setEstimateCommand_cardNotInDeck_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new SetEstimateCommand(NOT_IN_DECK, GLIDE))
            .expectNoEvents();
    }

    @Test
    void setEstimateCommand_sameCard_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectNoEvents();
    }

    @Test
    void setEstimateCommand_whileWatching_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_WATCHES)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectNoEvents();
    }

    @Test
    void setEstimateCommand_withoutASeat_isIgnored() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetEstimateCommand(FIVE, GLIDE))
            .expectNoEvents();
    }

    @Test
    void setEstimateCommand_afterTheReveal_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetEstimateCommand(THREE, GLIDE))
            .expectNoEvents();
    }

    private static LobbyEvent timerEndsAt(Instant moment) {
        return new EstimationStartedEvent(SESSION, new RoundTimer.Running(moment));
    }
}
