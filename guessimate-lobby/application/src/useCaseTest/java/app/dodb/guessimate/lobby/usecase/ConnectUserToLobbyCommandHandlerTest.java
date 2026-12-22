package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.usecase.stubs.UsernameGeneratorStub;
import app.dodb.smd.api.event.Event;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class ConnectUserToLobbyCommandHandlerTest extends CommandHandlerTestBase {

    @Inject
    protected UsernameGeneratorStub usernameGenerator;

    @BeforeEach
    void setUp() {
        usernameGenerator.stubNextUsername(USERNAME_VALUE);
    }

    @Test
    void withUsername() {
        given();

        smd.send(
            new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.of(ANOTHER_USERNAME_VALUE), Optional.empty())
        );

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE));
        assertThat(snapshot().users())
            .containsExactly(new UserInfo(USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Undecided(), new Reaction.None(), true));
    }

    @Test
    void withoutUsername() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.empty(), Optional.empty()));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));
        assertThat(snapshot().users())
            .containsExactly(new UserInfo(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Undecided(), new Reaction.None(), true));
    }

    @Test
    void withCardBack() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.empty(), Optional.of(ANOTHER_CARD_BACK_VALUE)));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, ANOTHER_CARD_BACK_VALUE));
    }

    @Test
    void withCardBackThatIsNotOffered_getsTheDefault() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.empty(), Optional.of("unknown")));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));
    }

    @Test
    void withAutoJoinEstimator() {
        given(
            new AutoJoinUpdatedEvent(SESSION_ID_VALUE, AutoJoin.ESTIMATOR)
        );

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.empty(), Optional.empty()));

        assertThat(changes())
            .containsExactly(
                new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
                new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ESTIMATOR));
        assertThat(snapshot().users())
            .containsExactly(new UserInfo(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Playing(new Vote.NotVoted()), new Reaction.None(), true));
    }

    @Test
    void withAutoJoinObserver() {
        given(
            new AutoJoinUpdatedEvent(SESSION_ID_VALUE, AutoJoin.OBSERVER)
        );

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.empty(), Optional.empty()));

        assertThat(changes())
            .containsExactly(
                new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
                new UserRoleSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, OBSERVER));
        assertThat(snapshot().users())
            .containsExactly(new UserInfo(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, new Seat.Watching(), new Reaction.None(), true));
    }

    @Test
    void withUsernameOfMaximumLength() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.of("abcdefghijklmnop"), Optional.empty()));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, "abcdefghijklmnop", CARD_BACK_VALUE));
    }

    @Test
    void withTooLongUsername_keepsFirstCharacters() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.of("abcdefghijklmnopqrs"), Optional.empty()));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, "abcdefghijklmnop", CARD_BACK_VALUE));
    }

    @Test
    void withTooLongUsername_doesNotCutEmojiInHalf() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.of("abcdefghijklmno🦊"), Optional.empty()));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, "abcdefghijklmno", CARD_BACK_VALUE));
    }

    @Test
    void withBlankUsername_generatesUsername() {
        given();

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID_VALUE, USER_ID_VALUE, Optional.of("  "), Optional.empty()));

        assertThat(changes())
            .containsExactly(new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE));
    }

    private List<Event> changes() {
        return smd.getEvents().subList(0, smd.getEvents().size() - 1);
    }

    private LobbyInfoSetEvent snapshot() {
        return (LobbyInfoSetEvent) smd.getEvents().getLast();
    }
}
