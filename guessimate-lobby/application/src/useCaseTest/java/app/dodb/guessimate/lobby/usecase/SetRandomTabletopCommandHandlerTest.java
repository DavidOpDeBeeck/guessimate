package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.command.SetRandomTabletopCommand;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.usecase.stubs.TabletopRepositoryStub;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.PLAIN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.POND;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.RANDOM_GAVE_OAK;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;

@UseCaseTest
class SetRandomTabletopCommandHandlerTest {

    @Inject
    private LobbyFixture fixture;
    @Inject
    private TabletopRepositoryStub tabletops;

    @Test
    void setRandomTabletopCommand_changesTheTableRightAway() {
        tabletops.stubShuffledIds(OAK, POND, PLAIN);

        fixture.given(ANNA_JOINED)
            .when(ANNA, new SetRandomTabletopCommand())
            .expectEvents(RANDOM_GAVE_OAK);
    }

    @Test
    void setRandomTabletopCommand_currentTableComesFirst_takesTheNext() {
        tabletops.stubShuffledIds(POND, OAK, PLAIN);

        fixture.given(ANNA_JOINED, new TabletopSetEvent(SESSION, POND))
            .when(ANNA, new SetRandomTabletopCommand())
            .expectEvents(RANDOM_GAVE_OAK);
    }

    @Test
    void setRandomTabletopCommand_alreadyRandom_isIgnored() {
        fixture.given(ANNA_JOINED, BEN_JOINED, RANDOM_GAVE_OAK)
            .when(BEN, new SetRandomTabletopCommand())
            .expectNoEvents();
    }
}
