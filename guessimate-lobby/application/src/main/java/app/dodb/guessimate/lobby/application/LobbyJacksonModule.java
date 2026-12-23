package app.dodb.guessimate.lobby.application;

import app.dodb.guessimate.lobby.api.event.RoundTimer;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import tools.jackson.databind.module.SimpleModule;

public class LobbyJacksonModule extends SimpleModule {

    public LobbyJacksonModule() {
        setMixInAnnotation(RoundTimer.class, RoundTimerMixin.class);
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = RoundTimer.Off.class, name = "OFF"),
        @JsonSubTypes.Type(value = RoundTimer.Running.class, name = "RUNNING")
    })
    private interface RoundTimerMixin {
    }
}
