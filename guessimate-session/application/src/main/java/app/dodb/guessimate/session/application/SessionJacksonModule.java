package app.dodb.guessimate.session.application;

import app.dodb.guessimate.session.api.Turnout;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import tools.jackson.databind.module.SimpleModule;

public class SessionJacksonModule extends SimpleModule {

    public SessionJacksonModule() {
        setMixInAnnotation(Turnout.class, TurnoutMixin.class);
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Turnout.Everyone.class, name = "EVERYONE"),
        @JsonSubTypes.Type(value = Turnout.NotEveryone.class, name = "NOT_EVERYONE")
    })
    private interface TurnoutMixin {
    }
}
