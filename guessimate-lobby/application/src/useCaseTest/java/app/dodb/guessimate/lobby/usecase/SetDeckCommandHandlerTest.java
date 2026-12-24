package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetDeckCommand;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.session.api.query.FindDeckByNameQuery;
import app.dodb.smd.test.SMDTestExtension;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;

@UseCaseTest
class SetDeckCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private SMDTestExtension smd;

    @Test
    void setDeckCommand_changesIt() {
        smd.stubQuery(new FindDeckByNameQuery(T_SHIRT.name()), Optional.of(T_SHIRT));

        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetDeckCommand(T_SHIRT.name()))
            .expectEvents(new DeckSetEvent(SESSION, T_SHIRT));
    }

    @Test
    void setDeckCommand_cardsOnTheTable_givesThemBackFirst() {
        smd.stubQuery(new FindDeckByNameQuery(T_SHIRT.name()), Optional.of(T_SHIRT));

        fixture.given(ANNA_JOINED, ANNA_PLAYS, BEN_JOINED, BEN_PLAYS, ANNA_VOTED_FIVE)
            .when(BEN, new SetDeckCommand(T_SHIRT.name()))
            .expectEvents(ANNA_TOOK_THE_CARD_BACK, new DeckSetEvent(SESSION, T_SHIRT));
    }

    @Test
    void setDeckCommand_afterTheReveal_leavesTheRevealedCards() {
        smd.stubQuery(new FindDeckByNameQuery(T_SHIRT.name()), Optional.of(T_SHIRT));

        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetDeckCommand(T_SHIRT.name()))
            .expectEvents(new DeckSetEvent(SESSION, T_SHIRT));
    }

    @Test
    void setDeckCommand_same_isIgnored() {
        smd.stubQuery(new FindDeckByNameQuery(FIBONACCI.name()), Optional.of(FIBONACCI));

        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetDeckCommand(FIBONACCI.name()))
            .expectNoEvents();
    }

    @Test
    void setDeckCommand_unknown_isIgnored() {
        smd.stubQuery(new FindDeckByNameQuery("unknown"), Optional.empty());

        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetDeckCommand("unknown"))
            .expectNoEvents();
    }
}
