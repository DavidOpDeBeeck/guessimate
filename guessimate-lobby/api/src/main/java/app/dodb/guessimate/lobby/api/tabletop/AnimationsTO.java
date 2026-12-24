package app.dodb.guessimate.lobby.api.tabletop;

import java.util.List;

import static java.util.Objects.requireNonNull;

public record AnimationsTO(List<String> ambient, AnimationTO cardLanded, AnimationTO consensus) {

    public AnimationsTO {
        ambient = List.copyOf(ambient);
        requireNonNull(cardLanded);
        requireNonNull(consensus);
    }
}
