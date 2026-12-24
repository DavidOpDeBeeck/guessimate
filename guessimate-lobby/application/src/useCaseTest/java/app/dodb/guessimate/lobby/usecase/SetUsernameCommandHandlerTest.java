package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetUsernameCommand;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetUsernameCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setUsernameCommand_changesIt() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetUsernameCommand("Annabel"))
            .expectEvents(new UsernameSetEvent(SESSION, ANNA.userId(), "Annabel"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Anna", "  "})
    void setUsernameCommand_sameOrBlank_isIgnored(String username) {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetUsernameCommand(username))
            .expectNoEvents();
    }
}
