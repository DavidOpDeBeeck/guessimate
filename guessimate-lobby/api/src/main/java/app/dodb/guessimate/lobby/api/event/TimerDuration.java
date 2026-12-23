package app.dodb.guessimate.lobby.api.event;

import java.time.Duration;
import java.time.Instant;

public enum TimerDuration {
    DISABLED {
        @Override
        public RoundTimer start(Instant now) {
            return new RoundTimer.Off();
        }
    },
    FIVE_SECONDS {
        @Override
        public RoundTimer start(Instant now) {
            return running(now, Duration.ofSeconds(5));
        }
    },
    TEN_SECONDS {
        @Override
        public RoundTimer start(Instant now) {
            return running(now, Duration.ofSeconds(10));
        }
    },
    THIRTY_SECONDS {
        @Override
        public RoundTimer start(Instant now) {
            return running(now, Duration.ofSeconds(30));
        }
    };

    public abstract RoundTimer start(Instant now);

    private static RoundTimer running(Instant now, Duration duration) {
        return new RoundTimer.Running(now.plus(duration));
    }
}
