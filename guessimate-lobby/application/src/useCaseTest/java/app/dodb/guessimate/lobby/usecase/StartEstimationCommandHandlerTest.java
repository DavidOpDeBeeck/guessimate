package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.StartEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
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
            new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off())
        );

        send(new StartEstimationCommand());

        assertThat(smd.getEvents())
            .containsExactly(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(TIMESTAMP.plusSeconds(30))));
    }

    private void send(StartEstimationCommand command) {
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, USER_ID_VALUE, command));
    }
}
