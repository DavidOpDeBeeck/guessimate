package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetCardBackCommand;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CLASSIC;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.KOI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetCardBackCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setCardBackCommand_changesIt() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetCardBackCommand(KOI))
            .expectEvents(new CardBackSetEvent(SESSION, ANNA.userId(), KOI));
    }

    @ParameterizedTest
    @ValueSource(strings = {CLASSIC, "unknown", ""})
    void setCardBackCommand_sameOrUnknown_isIgnored(String cardBack) {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetCardBackCommand(cardBack))
            .expectNoEvents();
    }
}
