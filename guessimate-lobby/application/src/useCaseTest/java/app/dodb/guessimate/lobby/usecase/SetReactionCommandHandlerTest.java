package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetReactionCommand;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.Vote;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LIKED_IT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_WATCHES;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_VOTED_THREE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ben;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.revealed;
import static app.dodb.guessimate.lobby.api.event.Emoji.FIRE;
import static app.dodb.guessimate.lobby.api.event.Emoji.THUMBS_UP;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;

@UseCaseTest
class SetReactionCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setReactionCommand_afterTheReveal_sticksIt() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectEvents(ANNA_LIKED_IT);
    }

    @Test
    void setReactionCommand_whileWatching_sticksItToo() {
        fixture.given(ANNA_JOINED, ANNA_WATCHES, BEN_JOINED, BEN_PLAYS, BEN_VOTED_THREE, revealed(ben(new Vote.Voted(THREE, NOON))))
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectEvents(ANNA_LIKED_IT);
    }

    @Test
    void setReactionCommand_another_replacesIt() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE, ANNA_LIKED_IT)
            .when(ANNA, new SetReactionCommand(FIRE))
            .expectEvents(new ReactionSetEvent(SESSION, ANNA.userId(), FIRE));
    }

    @Test
    void setReactionCommand_same_takesItAway() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE, ANNA_LIKED_IT)
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectEvents(new ReactionClearedEvent(SESSION, ANNA.userId()));
    }

    @Test
    void setReactionCommand_whileTheyAreOff_isIgnored() {
        fixture.given(new ReactionsDisabledEvent(SESSION), ANNA_JOINED, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_REVEALED_FIVE)
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectNoEvents();
    }

    @Test
    void setReactionCommand_beforeTheReveal_isIgnored() {
        fixture.given(ANNA_JOINED, ANNA_PLAYS)
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectNoEvents();
    }

    @Test
    void setReactionCommand_withoutASeat_isIgnored() {
        fixture.given(ANNA_JOINED, BEN_JOINED, BEN_PLAYS, BEN_VOTED_THREE, revealed(ben(new Vote.Voted(THREE, NOON))))
            .when(ANNA, new SetReactionCommand(THUMBS_UP))
            .expectNoEvents();
    }
}
