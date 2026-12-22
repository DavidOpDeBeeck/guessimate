package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetCardBackCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USERNAME_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class SetCardBackCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void setsCardBack() {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE)
        );

        send(new SetCardBackCommand(ANOTHER_CARD_BACK_VALUE));

        assertThat(smd.getEvents())
            .containsExactly(new CardBackSetEvent(SESSION_ID_VALUE, USER_ID_VALUE, ANOTHER_CARD_BACK_VALUE));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {CARD_BACK_VALUE, "unknown", ""})
    void whenTheSameOrNotOffered(String cardBack) {
        given(
            new UserConnectedEvent(SESSION_ID_VALUE, USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE)
        );

        send(new SetCardBackCommand(cardBack));

        assertThat(smd.getEvents()).isEmpty();
    }

    private void send(SetCardBackCommand command) {
        smd.send(new UserActionCommand<>(SESSION_ID_VALUE, USER_ID_VALUE, command));
    }
}
