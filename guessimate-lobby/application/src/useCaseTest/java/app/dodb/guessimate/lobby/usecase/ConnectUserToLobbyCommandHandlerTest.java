package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.usecase.stubs.UsernameGeneratorStub;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_WATCHES;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_VOTED_THREE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CLASSIC;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.KOI;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.NEW_LOBBY;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.RANDOM_GAVE_OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ben;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.revealed;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@UseCaseTest
class ConnectUserToLobbyCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private UsernameGeneratorStub usernameGenerator;

    @Test
    void connectUserToLobbyCommand_withANameAndACardBack_keepsThem() {
        fixture.given()
            .when(ANNA, joining("Anna", KOI))
            .expectEvents(
                new UserConnectedEvent(SESSION, ANNA.userId(), "Anna", KOI),
                lobbyWith(Round.fresh(), new UserInfo(ANNA.userId(), "Anna", KOI, new Seat.Undecided(), new Reaction.None(), true)));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = "  ")
    void connectUserToLobbyCommand_noNameOrABlankOne_getsAGeneratedOne(String username) {
        usernameGenerator.stubNextUsername("Otter");

        fixture.given()
            .when(ANNA, new ConnectUserToLobbyCommand(SESSION, Optional.ofNullable(username), Optional.empty()))
            .expectEvents(
                new UserConnectedEvent(SESSION, ANNA.userId(), "Otter", CLASSIC),
                lobbyWith(Round.fresh(), new UserInfo(ANNA.userId(), "Otter", CLASSIC, new Seat.Undecided(), new Reaction.None(), true)));
    }

    @Test
    void connectUserToLobbyCommand_unknownCardBack_getsTheDefault() {
        fixture.given()
            .when(ANNA, joining("Anna", "unknown"))
            .expectEvents(
                ANNA_JOINED,
                lobbyWith(Round.fresh(), anna(new Seat.Undecided())));
    }

    @Test
    void connectUserToLobbyCommand_autoJoinAsEstimator_takesASeat() {
        fixture.given(new AutoJoinUpdatedEvent(SESSION, AutoJoin.ESTIMATOR))
            .when(ANNA, joining("Anna", CLASSIC))
            .expectEvents(
                ANNA_JOINED,
                ANNA_PLAYS,
                new LobbyInfoSetEvent(SESSION, NEW_LOBBY.withAutoJoin(AutoJoin.ESTIMATOR), Round.fresh(), List.of(anna(new Seat.Playing(new Vote.NotVoted())))));
    }

    @Test
    void connectUserToLobbyCommand_autoJoinAsObserver_watches() {
        fixture.given(new AutoJoinUpdatedEvent(SESSION, AutoJoin.OBSERVER))
            .when(ANNA, joining("Anna", CLASSIC))
            .expectEvents(
                ANNA_JOINED,
                ANNA_WATCHES,
                new LobbyInfoSetEvent(SESSION, NEW_LOBBY.withAutoJoin(AutoJoin.OBSERVER), Round.fresh(), List.of(anna(new Seat.Watching()))));
    }

    @Test
    void connectUserToLobbyCommand_afterTheReveal_getsTheRoundAsItWasRevealed() {
        fixture.given(BEN_JOINED, BEN_PLAYS, BEN_VOTED_THREE, revealed(ben(new Vote.Voted(THREE, NOON))), new DeckSetEvent(SESSION, T_SHIRT), BEN_LEFT)
            .when(ANNA, joining("Anna", CLASSIC))
            .expectEvents(
                ANNA_JOINED,
                new LobbyInfoSetEvent(SESSION, NEW_LOBBY.withDeck(T_SHIRT), new Round.Revealed(ROUND_1, FIBONACCI, List.of(ben(new Vote.Voted(THREE, NOON)))), List.of(anna(new Seat.Undecided()))));
    }

    @Test
    void connectUserToLobbyCommand_randomTable_getsTheTableEveryoneHas() {
        fixture.given(RANDOM_GAVE_OAK)
            .when(ANNA, joining("Anna", CLASSIC))
            .expectEvents(
                ANNA_JOINED,
                new LobbyInfoSetEvent(SESSION, NEW_LOBBY.withTabletop(new TabletopChoice.Random(OAK)), Round.fresh(), List.of(anna(new Seat.Undecided()))));
    }

    @Test
    void connectUserToLobbyCommand_unknownLobby_isRefused() {
        assertThatThrownBy(() -> fixture.when(ANNA, joining("Anna", CLASSIC)))
            .isInstanceOf(NoSuchElementException.class);
    }

    private static ConnectUserToLobbyCommand joining(String username, String cardBack) {
        return new ConnectUserToLobbyCommand(SESSION, Optional.of(username), Optional.of(cardBack));
    }

    private static LobbyInfoSetEvent lobbyWith(Round round, UserInfo... users) {
        return new LobbyInfoSetEvent(SESSION, NEW_LOBBY, round, List.of(users));
    }

    private static UserInfo anna(Seat seat) {
        return new UserInfo(ANNA.userId(), "Anna", CLASSIC, seat, new Reaction.None(), true);
    }
}
