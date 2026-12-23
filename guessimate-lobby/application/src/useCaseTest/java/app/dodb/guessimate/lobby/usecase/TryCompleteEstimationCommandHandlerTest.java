package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.ClearEstimateCommand;
import app.dodb.guessimate.lobby.api.command.CompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.SetAutoRevealCommand;
import app.dodb.guessimate.lobby.api.command.SetEstimateCommand;
import app.dodb.guessimate.lobby.api.command.SetUserRoleCommand;
import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aPlayer;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.anotherPlayer;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class TryCompleteEstimationCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void withoutAutoReveal() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void withoutEstimate() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void whenEveryoneVotedAndTimerExpired_completesOnce() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.Everyone(Duration.ZERO)), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(1))),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)))));
    }

    @Test
    void whenTimerExpiredWithEstimates_completes() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.NotEveryone()), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(1))),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(
                aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)),
                anotherPlayer(new Vote.NotVoted()))));
    }

    @Test
    void whenTimerExpiredWithoutEstimates_stopsTimer() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(1)))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new RoundTimerSetEvent(SESSION_ID_VALUE, new RoundTimer.Off()));
    }

    @Test
    void whenTimerStoppedWithoutEstimates_firstEstimateDoesNotComplete() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(1)))
        );
        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, new SetEstimateCommand(ESTIMATE_VALUE, GLIDE)));

        assertThat(smd.getEvents())
            .containsExactly(
                new RoundTimerSetEvent(SESSION_ID_VALUE, new RoundTimer.Off()),
                new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP));
    }

    @Test
    void whenTimerNotExpired() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.plusSeconds(30)))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void whenRevealIsDue_completes() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.Everyone(Duration.ZERO)), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)))));
    }

    @Test
    void whenRevealIsNotDueYet_waits_evenWhenTimerExpired() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(1))),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(2))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void whenEstimateTakenBack_cancelsReveal() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(2))
        );

        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, new ClearEstimateCommand()));

        assertThat(smd.getEvents())
            .containsExactly(new EstimateClearedEvent(SESSION_ID_VALUE, USER_ID_VALUE), new RevealCancelledEvent(SESSION_ID_VALUE));
    }

    @Test
    void whenSomeoneSitsDown_cancelsReveal() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(2))
        );

        smd.stubPrincipal(new Actor.Person(ANOTHER_USER_ID_VALUE));
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, new SetUserRoleCommand(ESTIMATOR)));

        assertThat(smd.getEvents())
            .containsExactly(new UserRoleSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ESTIMATOR), new RevealCancelledEvent(SESSION_ID_VALUE));
    }

    @Test
    void whenAutoRevealTurnedOff_cancelsReveal() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(2))
        );

        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, new SetAutoRevealCommand(false)));

        assertThat(smd.getEvents())
            .containsExactly(new AutoRevealDisabledEvent(SESSION_ID_VALUE), new RevealCancelledEvent(SESSION_ID_VALUE));
    }

    @Test
    void whenRevealedByHand_completesAtOnce() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.Everyone(Duration.ZERO)), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(2))
        );

        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, new CompleteEstimationCommand()));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)))));
    }

    @Test
    void whenTimerExpiresAfterTheCommand() {
        smd.stubTimestamp(TIMESTAMP.minusSeconds(60));
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.minusSeconds(30)))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }
}
