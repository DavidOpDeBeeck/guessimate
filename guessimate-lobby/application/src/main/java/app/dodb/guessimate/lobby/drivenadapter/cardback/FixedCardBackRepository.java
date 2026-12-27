package app.dodb.guessimate.lobby.drivenadapter.cardback;

import app.dodb.guessimate.lobby.port.CardBackRepository;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class FixedCardBackRepository implements CardBackRepository {

    private static final List<String> IDS = List.of(
        "classic",
        "blue",
        "green",
        "yellow",
        "holo",
        "prism",
        "terrazzo",
        "azulejo",
        "koi",
        "turtle",
        "blossom",
        "wheat-field",
        "starry-night"
    );

    @Override
    public boolean exists(String id) {
        return IDS.contains(id);
    }

    @Override
    public String getDefault() {
        return IDS.getFirst();
    }
}
