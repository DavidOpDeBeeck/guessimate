package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.StartEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class StartEstimationCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void startsEstimation() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE)
        );

        send(new StartEstimationCommand());

        assertThat(smd.getEvents())
            .hasSize(1)
            .first()
            .isInstanceOf(EstimationStartedEvent.class);
    }

    @Test
    void afterEstimationAlreadyStarted() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off())
        );

        send(new StartEstimationCommand());

        assertThat(smd.getEvents())
            .containsExactly(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));
    }

    @Test
    void afterTimerStoppedWithoutEstimates_startsTimerAgain() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new TimerDurationSetEvent(SESSION_ID_VALUE, THIRTY_SECONDS),
            new RoundTimerSetEvent(SESSION_ID_VALUE, new RoundTimer.Off())
        );

        send(new StartEstimationCommand());

        assertThat(smd.getEvents())
            .containsExactly(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.plusSeconds(30))));
    }

    @Test
    void duringTheCountdown_startsWithoutIt() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new AutoRevealEnabledEvent(SESSION_ID_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new RevealScheduledEvent(SESSION_ID_VALUE, TIMESTAMP.plusSeconds(3))
        );

        send(new StartEstimationCommand());

        assertThat(smd.getEvents()).containsExactly(
            new EstimateClearedEvent(SESSION_ID_VALUE, USER_ID_VALUE),
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));
    }

    private void send(StartEstimationCommand command) {
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, command));
    }
}
