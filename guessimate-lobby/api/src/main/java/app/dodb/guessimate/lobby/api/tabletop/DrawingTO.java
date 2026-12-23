package app.dodb.guessimate.lobby.api.tabletop;

import static java.util.Objects.requireNonNull;

public sealed interface DrawingTO {

    record DayAndNight(String light, String dark) implements DrawingTO {

        public DayAndNight {
            requireNonNull(light);
            requireNonNull(dark);
        }
    }

    record AlwaysDark(String dark) implements DrawingTO {

        public AlwaysDark {
            requireNonNull(dark);
        }
    }
}
