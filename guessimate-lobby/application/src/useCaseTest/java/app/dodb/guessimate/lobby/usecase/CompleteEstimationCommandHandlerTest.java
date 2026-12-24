package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.ClearEstimateCommand;
import app.dodb.guessimate.lobby.api.command.CompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.SetDeckCommand;
import app.dodb.guessimate.lobby.api.command.SetUserRoleCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.command.WebSocketCommand;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.domain.UserId;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.guessimate.session.api.query.FindDeckByNameQuery;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aPlayer;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.anotherPlayer;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static app.dodb.guessimate.lobby.usecase.LobbyTestConstants.SESSION_ID;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ANOTHER_DECK_NAME;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ANOTHER_ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.anotherDeckTO;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class CompleteEstimationCommandHandlerTest extends CommandHandlerTestBase {

    @BeforeEach
    void setUp() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.Everyone(Duration.ZERO)), ESTIMATION_ID_VALUE);
    }

    @Test
    void manually() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );

        send(new CompleteEstimationCommand());

        assertThat(smd.getEvents())
            .hasSize(1)
            .first()
            .isInstanceOf(EstimationCompletedEvent.class);
    }

    @Test
    void whenEveryoneVoted_passesTimeBetweenFirstAndLastVoteOn() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE, ANOTHER_ESTIMATE_VALUE), new Turnout.Everyone(Duration.ofSeconds(2))), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP.plusSeconds(2))
        );

        send(new CompleteEstimationCommand());

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(
                aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP.plusSeconds(2))),
                anotherPlayer(new Vote.Voted(ANOTHER_ESTIMATE_VALUE, TIMESTAMP)))));
    }

    @Test
    void whenSomeoneDidNotVote_passesNoTimeOn() {
        smd.stubCommand(new AddEstimationCommand(SESSION_ID_VALUE, aDeckTO(), List.of(ESTIMATE_VALUE), new Turnout.NotEveryone()), ESTIMATION_ID_VALUE);
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new UserConnectedEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, ANOTHER_USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );

        send(new CompleteEstimationCommand());

        assertThat(smd.getEvents())
            .containsExactly(new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(
                aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)),
                anotherPlayer(new Vote.NotVoted()))));
    }

    @Test
    void keepsThePlayersOfTheRound_whateverTheyDoAfterwards() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP)
        );
        smd.stubQuery(new FindDeckByNameQuery(ANOTHER_DECK_NAME), Optional.of(anotherDeckTO()));

        send(new CompleteEstimationCommand());
        send(new ClearEstimateCommand());
        send(new SetDeckCommand(ANOTHER_DECK_NAME));
        send(new SetUserRoleCommand(OBSERVER));

        assertThat(smd.getEvents()).containsExactly(
            new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)))),
            new DeckSetEvent(SESSION_ID_VALUE, anotherDeckTO()),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, OBSERVER));
        assertThat(lobbyRepository.findBySessionId(SESSION_ID).orElseThrow().snapshotFor(new UserId(USER_ID_VALUE)).round())
            .isEqualTo(new Round.Revealed(ESTIMATION_ID_VALUE, aDeckTO(), List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP)))));
    }

    @Test
    void whenNoEstimates() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR)
        );

        send(new CompleteEstimationCommand());

        assertThat(smd.getEvents()).isEmpty();
    }

    @Test
    void whenAlreadyCompleted() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR),
            new EstimateSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATE_VALUE, GLIDE, TIMESTAMP),
            new EstimationCompletedEvent(SESSION_ID_VALUE, ESTIMATION_ID_VALUE, List.of(aPlayer(new Vote.Voted(ESTIMATE_VALUE, TIMESTAMP))))
        );

        send(new CompleteEstimationCommand());

        assertThat(smd.getEvents()).isEmpty();
    }

    private void send(WebSocketCommand command) {
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, command));
    }
}
