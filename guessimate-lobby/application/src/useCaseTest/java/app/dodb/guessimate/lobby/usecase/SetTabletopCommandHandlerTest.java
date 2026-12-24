package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetTabletopCommand;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.PLAIN;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetTabletopCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setTabletopCommand_changesIt() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetTabletopCommand(OAK))
            .expectEvents(new TabletopSetEvent(SESSION, OAK));
    }

    @ParameterizedTest
    @ValueSource(strings = {PLAIN, "unknown", ""})
    void setTabletopCommand_sameOrUnknown_isIgnored(String tabletop) {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetTabletopCommand(tabletop))
            .expectNoEvents();
    }
}
