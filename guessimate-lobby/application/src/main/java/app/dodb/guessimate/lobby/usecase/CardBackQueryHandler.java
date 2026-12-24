package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import app.dodb.guessimate.lobby.api.query.FindAllCardBacksQuery;
import app.dodb.guessimate.lobby.api.query.FindCardBackDrawingQuery;
import app.dodb.guessimate.lobby.port.CardBackRepository;
import app.dodb.smd.api.query.QueryHandler;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class CardBackQueryHandler {

    private final CardBackRepository cardBackRepository;

    public CardBackQueryHandler(CardBackRepository cardBackRepository) {
        this.cardBackRepository = cardBackRepository;
    }

    @QueryHandler
    public List<CardBackTO> handle(FindAllCardBacksQuery query) {
        return cardBackRepository.findAll();
    }

    @QueryHandler
    public Optional<String> handle(FindCardBackDrawingQuery query) {
        return cardBackRepository.findDrawing(query.cardBack());
    }
}
