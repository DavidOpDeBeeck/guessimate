package app.dodb.guessimate.lobby.usecase.stubs;

import app.dodb.guessimate.lobby.port.CardBackRepository;
import app.dodb.smd.spring.test.scope.annotation.SMDTestScope;
import org.springframework.stereotype.Component;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CLASSIC;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.KOI;

@Component
@SMDTestScope
public class CardBackRepositoryStub implements CardBackRepository {

    @Override
    public boolean exists(String id) {
        return CLASSIC.equals(id) || KOI.equals(id);
    }

    @Override
    public String getDefault() {
        return CLASSIC;
    }
}
