package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.CompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.smd.test.SMDTestExtension;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_VOTED_THREE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.anna;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ben;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.revealed;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.EVERYONE_AT_ONCE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_EVERYONE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;
import static java.time.Duration.ofSeconds;

@UseCaseTest
class CompleteEstimationCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private SMDTestExtension smd;

    @Test
    void completeEstimationCommand_everyoneVoted_addsTheRoundWithTheTimeBetweenTheirVotes() {
        var twoSecondsLater = NOON.plusSeconds(2);
        stubAddingRoundToSession(List.of(FIVE, THREE), new Turnout.Everyone(ofSeconds(2)));

        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, BEN_VOTED_THREE, new EstimateSetEvent(SESSION, ANNA.userId(), FIVE, GLIDE, twoSecondsLater))
            .when(ANNA, new CompleteEstimationCommand())
            .expectEvents(revealed(anna(new Vote.Voted(FIVE, twoSecondsLater)), ben(new Vote.Voted(THREE, NOON))));
    }

    @Test
    void completeEstimationCommand_someoneDidNotVote_addsTheRoundWithoutThem() {
        stubAddingRoundToSession(List.of(FIVE), NOT_EVERYONE);

        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(BEN, new CompleteEstimationCommand())
            .expectEvents(revealed(anna(new Vote.Voted(FIVE, NOON)), ben(new Vote.NotVoted())));
    }

    @Test
    void completeEstimationCommand_duringTheCountdown_revealsAtOnce() {
        stubAddingRoundToSession(List.of(FIVE), EVERYONE_AT_ONCE);

        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, REVEAL_SCHEDULED)
            .when(ANNA, new CompleteEstimationCommand())
            .expectEvents(ANNA_REVEALED_FIVE);
    }

    @Test
    void completeEstimationCommand_nobodyVoted_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new CompleteEstimationCommand())
            .expectNoEvents();
    }

    @Test
    void completeEstimationCommand_afterTheReveal_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new CompleteEstimationCommand())
            .expectNoEvents();
    }

    private void stubAddingRoundToSession(List<String> votes, Turnout turnout) {
        smd.stubCommand(new AddEstimationCommand(SESSION, FIBONACCI, votes, turnout), ROUND_1);
    }
}
