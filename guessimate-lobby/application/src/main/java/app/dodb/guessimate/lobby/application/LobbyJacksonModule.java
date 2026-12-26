package app.dodb.guessimate.lobby.application;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.Reaction;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.Seat;
import app.dodb.guessimate.lobby.api.event.TabletopChoice;
import app.dodb.guessimate.lobby.api.event.Vote;
import app.dodb.guessimate.lobby.api.tabletop.AnimationTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.OverlayTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import tools.jackson.databind.module.SimpleModule;

public class LobbyJacksonModule extends SimpleModule {

    public LobbyJacksonModule() {
        setMixInAnnotation(Actor.class, ActorMixin.class);
        setMixInAnnotation(AnimationTO.class, AnimationMixin.class);
        setMixInAnnotation(Countdown.class, CountdownMixin.class);
        setMixInAnnotation(DrawingTO.class, DrawingMixin.class);
        setMixInAnnotation(OverlayTO.class, OverlayMixin.class);
        setMixInAnnotation(PlacematTO.class, PlacematMixin.class);
        setMixInAnnotation(Reaction.class, ReactionMixin.class);
        setMixInAnnotation(Round.class, RoundMixin.class);
        setMixInAnnotation(RoundTimer.class, RoundTimerMixin.class);
        setMixInAnnotation(Seat.class, SeatMixin.class);
        setMixInAnnotation(TabletopChoice.class, TabletopChoiceMixin.class);
        setMixInAnnotation(Vote.class, VoteMixin.class);
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Actor.Person.class, name = "PERSON"),
        @JsonSubTypes.Type(value = Actor.Server.class, name = "SERVER")
    })
    private interface ActorMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = AnimationTO.None.class, name = "NONE"),
        @JsonSubTypes.Type(value = AnimationTO.Playing.class, name = "PLAYING")
    })
    private interface AnimationMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Countdown.NotStarted.class, name = "NOT_STARTED"),
        @JsonSubTypes.Type(value = Countdown.Running.class, name = "RUNNING")
    })
    private interface CountdownMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = DrawingTO.DayAndNight.class, name = "DAY_AND_NIGHT"),
        @JsonSubTypes.Type(value = DrawingTO.AlwaysDark.class, name = "ALWAYS_DARK")
    })
    private interface DrawingMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = OverlayTO.None.class, name = "NONE"),
        @JsonSubTypes.Type(value = OverlayTO.Shown.class, name = "SHOWN")
    })
    private interface OverlayMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = PlacematTO.None.class, name = "NONE"),
        @JsonSubTypes.Type(value = PlacematTO.Laid.class, name = "LAID")
    })
    private interface PlacematMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Reaction.None.class, name = "NONE"),
        @JsonSubTypes.Type(value = Reaction.Given.class, name = "GIVEN")
    })
    private interface ReactionMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Round.Voting.class, name = "VOTING"),
        @JsonSubTypes.Type(value = Round.Revealed.class, name = "REVEALED")
    })
    private interface RoundMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = RoundTimer.Off.class, name = "OFF"),
        @JsonSubTypes.Type(value = RoundTimer.Running.class, name = "RUNNING")
    })
    private interface RoundTimerMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Seat.Undecided.class, name = "UNDECIDED"),
        @JsonSubTypes.Type(value = Seat.Watching.class, name = "WATCHING"),
        @JsonSubTypes.Type(value = Seat.Playing.class, name = "PLAYING")
    })
    private interface SeatMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = TabletopChoice.One.class, name = "ONE"),
        @JsonSubTypes.Type(value = TabletopChoice.Random.class, name = "RANDOM")
    })
    private interface TabletopChoiceMixin {
    }

    @JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
    @JsonSubTypes({
        @JsonSubTypes.Type(value = Vote.NotVoted.class, name = "NOT_VOTED"),
        @JsonSubTypes.Type(value = Vote.Voted.class, name = "VOTED")
    })
    private interface VoteMixin {
    }
}
