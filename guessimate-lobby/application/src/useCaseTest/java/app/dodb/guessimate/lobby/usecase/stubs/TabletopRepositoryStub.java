package app.dodb.guessimate.lobby.usecase.stubs;

import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.smd.spring.test.scope.annotation.SMDTestScope;
import org.springframework.stereotype.Component;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.PLAIN;

@Component
@SMDTestScope
public class TabletopRepositoryStub implements TabletopRepository {

    @Override
    public boolean exists(String id) {
        return PLAIN.equals(id) || OAK.equals(id);
    }

    @Override
    public String getDefault() {
        return PLAIN;
    }
}
