package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetTabletopCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class SetTabletopCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void whenNobodyHasChosen() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE)
        );

        send(new SetTabletopCommand(ANOTHER_TABLETOP_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new TabletopSetEvent(SESSION_ID_VALUE, ANOTHER_TABLETOP_VALUE));
    }

    @Test
    void whenAnotherWasChosen() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new TabletopSetEvent(SESSION_ID_VALUE, ANOTHER_TABLETOP_VALUE)
        );

        send(new SetTabletopCommand(TABLETOP_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new TabletopSetEvent(SESSION_ID_VALUE, TABLETOP_VALUE));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {ANOTHER_TABLETOP_VALUE, "unknown", ""})
    void whenTheSameOrNotOffered(String tabletop) {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE),
            new TabletopSetEvent(SESSION_ID_VALUE, ANOTHER_TABLETOP_VALUE)
        );

        send(new SetTabletopCommand(tabletop));

        assertThat(smd.getEvents()).isEmpty();
    }

    private void send(SetTabletopCommand command) {
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, USER_ID_VALUE, command));
    }
}
