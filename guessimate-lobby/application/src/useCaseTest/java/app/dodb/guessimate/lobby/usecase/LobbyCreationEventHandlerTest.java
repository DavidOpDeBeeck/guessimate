package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.guessimate.session.api.query.FindDefaultDeckQuery;
import app.dodb.smd.test.SMDTestExtension;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.LOBBY_CREATED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static org.assertj.core.api.Assertions.assertThat;

@UseCaseTest
class LobbyCreationEventHandlerTest {

    @Inject
    private SMDTestExtension smd;

    @Test
    void sessionCreatedEvent_createsItsLobby() {
        smd.stubQuery(new FindDefaultDeckQuery(), FIBONACCI);

        smd.send(new SessionCreatedEvent(SESSION));

        assertThat(smd.getEvents()).containsExactly(LOBBY_CREATED);
    }
}
