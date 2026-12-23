package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetAutoJoinCommand;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetAutoJoinCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;

    @Test
    void setAutoJoinCommand_changesIt() {
        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetAutoJoinCommand(AutoJoin.ESTIMATOR))
            .expectEvents(new AutoJoinUpdatedEvent(SESSION, AutoJoin.ESTIMATOR));
    }

    @Test
    void setAutoJoinCommand_disabled_turnsItOff() {
        fixture.given(ANNA_JOINED, new AutoJoinUpdatedEvent(SESSION, AutoJoin.ESTIMATOR))
            .when(ANNA, new SetAutoJoinCommand(AutoJoin.DISABLED))
            .expectEvents(new AutoJoinUpdatedEvent(SESSION, AutoJoin.DISABLED));
    }

    @Test
    void setAutoJoinCommand_same_isIgnored() {
        fixture.given(ANNA_JOINED, new AutoJoinUpdatedEvent(SESSION, AutoJoin.ESTIMATOR))
            .when(ANNA, new SetAutoJoinCommand(AutoJoin.ESTIMATOR))
            .expectNoEvents();
    }
}
