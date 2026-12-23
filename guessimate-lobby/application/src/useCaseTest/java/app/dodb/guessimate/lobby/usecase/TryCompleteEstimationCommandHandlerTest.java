package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetEstimateCommand;
import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import org.junit.jupiter.api.Test;

import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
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
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE)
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
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE)), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.minusSeconds(1)),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(ESTIMATE_VALUE)));
    }

    @Test
    void whenTimerExpiredWithEstimates_completes() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE)), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.minusSeconds(1)),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE)
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(ESTIMATE_VALUE)));
    }

    @Test
    void whenTimerExpiredWithoutEstimates_stopsTimer() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.minusSeconds(1))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new EstimationStartedEvent(SESSION_ID_VALUE, null));
    }

    @Test
    void whenTimerStoppedWithoutEstimates_firstEstimateDoesNotComplete() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.minusSeconds(1))
        );
        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, USER_ID_VALUE, new SetEstimateCommand(ESTIMATE_VALUE)));

        assertThat(smd.getEvents())
            .containsExactly(
                new EstimationStartedEvent(SESSION_ID_VALUE, null),
                new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE));
    }

    @Test
    void whenTimerNotExpired() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(30))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void whenTimerExpiresAfterTheCommand() {
        smd.stubTimestamp(TIMESTAMP.minusSeconds(60));
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimationStartedEvent(SESSION_ID_VALUE, TIMESTAMP.minusSeconds(30))
        );

        smd.send(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(smd.getEvents()).isEmpty();
    }
}
