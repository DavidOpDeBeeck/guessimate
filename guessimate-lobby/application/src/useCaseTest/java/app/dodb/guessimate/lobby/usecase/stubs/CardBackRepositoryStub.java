package app.dodb.guessimate.lobby.usecase.stubs;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import app.dodb.guessimate.lobby.port.CardBackRepository;
import app.dodb.smd.spring.test.scope.annotation.SMDTestScope;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_CARD_BACK_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CARD_BACK_VALUE;

@Component
@SMDTestScope
public class CardBackRepositoryStub implements CardBackRepository {

    private static final List<CardBackTO> CARD_BACKS = List.of(
        new CardBackTO(CARD_BACK_VALUE, "Classic"),
        new CardBackTO(ANOTHER_CARD_BACK_VALUE, "Koi")
    );

    @Override
    public List<CardBackTO> findAll() {
        return CARD_BACKS;
    }

    @Override
    public Optional<CardBackTO> findById(String id) {
        return CARD_BACKS.stream()
            .filter(cardBack -> cardBack.id().equals(id))
            .findFirst();
    }

    @Override
    public Optional<String> findDrawing(String id) {
        return findById(id).map(CardBackTO::name);
    }

    @Override
    public CardBackTO getDefault() {
        return CARD_BACKS.getFirst();
    }
}
