package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATING;
import static app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview.LobbyStatus.ESTIMATION_COMPLETED;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class LobbyMetricsViewEventHandlerIntegrationTest {

    @Inject
    LobbyMetricsViewEventHandler handler;
    @Inject
    LobbyMetricsViewSpringRepository repository;

    @Test
    void onLobbyCreatedEvent_createsMetricsView() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getCreatedAt()).isNotNull();
        assertThat(actual.getLastActivity()).isNotNull();
        assertThat(actual.getLastActivity()).isEqualTo(actual.getCreatedAt());
        assertThat(actual.getConnectedUserCount()).isZero();
        assertThat(actual.getEstimationsCompleted()).isZero();
    }

    @Test
    void onUserConnectedEvent_incrementsConnectedUserCount() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getConnectedUserCount()).isEqualTo(1);
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onMultipleUserConnectedEvents_incrementsConnectedUserCount() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        handle(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));
        handle(new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getConnectedUserCount()).isEqualTo(2);
    }

    @Test
    void onUserDisconnectedEvent_decrementsConnectedUserCount() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        handle(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));
        handle(new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE));

        handle(new UserDisconnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getConnectedUserCount()).isEqualTo(1);
    }

    @Test
    void onEstimationStartedEvent_setsStatusToEstimating() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));

        handle(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(Instant.now().plusSeconds(30))));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getStatus()).isEqualTo(ESTIMATING);
    }

    @Test
    void onEstimationStartedEvent_whenTimerStopped_staysEstimating() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        handle(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Running(Instant.now())));

        handle(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getStatus()).isEqualTo(ESTIMATING);
        assertThat(actual.getEstimationsCompleted()).isZero();
    }

    @Test
    void onEstimationCompletedEvent_setsStatusToCompletedAndIncrementsCounter() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));

        handle(new EstimationCompletedEvent(SESSION_ID_VALUE, "estimation-1", List.of("1", "2")));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getStatus()).isEqualTo(ESTIMATION_COMPLETED);
        assertThat(actual.getEstimationsCompleted()).isEqualTo(1);
    }

    @Test
    void onMultipleEstimationCompletedEvents_incrementsCounter() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));

        handle(new EstimationCompletedEvent(SESSION_ID_VALUE, "estimation-1", List.of("1")));
        handle(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));
        handle(new EstimationCompletedEvent(SESSION_ID_VALUE, "estimation-2", List.of("2")));
        handle(new EstimationStartedEvent(SESSION_ID_VALUE, new RoundTimer.Off()));
        handle(new EstimationCompletedEvent(SESSION_ID_VALUE, "estimation-3", List.of("3")));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getEstimationsCompleted()).isEqualTo(3);
    }

    @Test
    void onEstimateSetEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, Instant.now()));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onEstimateClearedEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new EstimateClearedEvent(SESSION_ID_VALUE, USER_ID_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onDeckSetEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new DeckSetEvent(SESSION_ID_VALUE, aDeckTO()));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onAutoRevealEnabledEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new AutoRevealEnabledEvent(SESSION_ID_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onAutoJoinUpdatedEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new AutoJoinUpdatedEvent(SESSION_ID_VALUE, AutoJoin.ESTIMATOR));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onTimerDurationSetEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new TimerDurationSetEvent(SESSION_ID_VALUE, THIRTY_SECONDS));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onReactionsEnabledEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new ReactionsEnabledEvent(SESSION_ID_VALUE));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    @Test
    void onUserRoleSetEvent_updatesLastActivity() {
        handle(new LobbyCreatedEvent(SESSION_ID_VALUE, aLobbyConfiguration()));
        var lastActivityBefore = repository.findById(SESSION_ID_VALUE).orElseThrow().getLastActivity();

        handle(new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR));

        var actual = repository.findById(SESSION_ID_VALUE).orElse(null);

        assertThat(actual).isNotNull();
        assertThat(actual.getLastActivity()).isAfterOrEqualTo(lastActivityBefore);
    }

    private void handle(LobbyEvent event) {
        handler.on(event, Instant.now());
    }
}
