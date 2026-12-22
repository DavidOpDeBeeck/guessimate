package app.dodb.guessimate.lobby.drivenadapter.cardback;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import app.dodb.guessimate.lobby.port.CardBackRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.Optional.ofNullable;

/**
 * Each card back has its drawing in {@code card-backs/<id>.svg}. They're drawn in a box of 100 by 140.
 */
@Component
public class ClasspathCardBackRepository implements CardBackRepository {

    /**
     * In the order they're offered: plain colours, then patterns, scenes and paintings.
     */
    private static final List<CardBackTO> CARD_BACKS = List.of(
        new CardBackTO("classic", "Classic"),
        new CardBackTO("blue", "Blue"),
        new CardBackTO("green", "Green"),
        new CardBackTO("yellow", "Yellow"),
        new CardBackTO("holo", "Holo"),
        new CardBackTO("prism", "Prism"),
        new CardBackTO("terrazzo", "Terrazzo"),
        new CardBackTO("azulejo", "Azulejo"),
        new CardBackTO("koi", "Koi"),
        new CardBackTO("turtle", "Turtle"),
        new CardBackTO("blossom", "Blossom"),
        new CardBackTO("wheat-field", "Wheat field"),
        new CardBackTO("starry-night", "Starry night")
    );

    private final Map<String, String> drawings = new HashMap<>();

    public ClasspathCardBackRepository() throws IOException {
        for (var cardBack : CARD_BACKS) {
            drawings.put(cardBack.id(), new ClassPathResource("card-backs/" + cardBack.id() + ".svg").getContentAsString(UTF_8));
        }
    }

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
        return ofNullable(drawings.get(id));
    }

    @Override
    public CardBackTO getDefault() {
        return CARD_BACKS.getFirst();
    }
}
