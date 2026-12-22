package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyInfo;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.api.query.FindLobbyInfoForUserQuery;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyData;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyView;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.UserData;
import app.dodb.smd.api.query.bus.QueryBus;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.Emoji.THUMBS_UP;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.FIVE_SECONDS;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NON_EXISTENT_SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
class FindLobbyInfoForUserQueryIntegrationTest {

    private static final Instant NOW = Instant.parse("2026-12-22T10:00:00Z");

    @Inject
    QueryBus queryBus;
    @Inject
    EntityManager entityManager;

    @Test
    void whenLobbyExists_thenReturnLobbyInfo() {
        var configuration = new LobbyConfiguration(aDeckTO(), ANOTHER_TABLETOP_VALUE, true, AutoJoin.ESTIMATOR, FIVE_SECONDS, true, false);
        var round = new Round.Voting(new RoundTimer.Running(NOW), new Countdown.Running(NOW.plusSeconds(3)));
        var seat = new Seat.Playing(new Vote.Voted(ESTIMATE_VALUE, NOW));
        entityManager.persist(new LobbyView(SESSION_ID_VALUE, new LobbyData(configuration, round, List.of(
            new UserData(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, seat, new Reaction.Given(THUMBS_UP)),
            new UserData(ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE)
        ))));
        entityManager.flush();
        entityManager.clear();

        var actual = queryBus.send(new FindLobbyInfoForUserQuery(SESSION_ID_VALUE, USER_ID_VALUE));

        assertThat(actual).contains(new LobbyInfo(
            SESSION_ID_VALUE,
            configuration,
            round,
            List.of(
                new UserInfo(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, seat, new Reaction.Given(THUMBS_UP), true),
                new UserInfo(ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Undecided(), new Reaction.None(), false)
            )
        ));
    }

    @Test
    void whenLobbyDoesNotExists_thenReturnEmpty() {
        var actual = queryBus.send(new FindLobbyInfoForUserQuery(NON_EXISTENT_SESSION_ID_VALUE, USER_ID_VALUE));

        assertThat(actual).isEmpty();
    }
}
