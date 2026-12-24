package app.dodb.guessimate.lobby.port;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;

import java.util.List;
import java.util.Optional;

public interface CardBackRepository {

    List<CardBackTO> findAll();

    Optional<CardBackTO> findById(String id);

    Optional<String> findDrawing(String id);

    CardBackTO getDefault();
}
