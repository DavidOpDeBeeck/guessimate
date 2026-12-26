package app.dodb.guessimate.application.eventstore;

import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.event.RandomTabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.EstimationRemovedEvent;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.smd.api.event.Event;
import app.dodb.smd.api.event.delivery.EventSelector;
import app.dodb.smd.api.event.delivery.EventSink;
import app.dodb.smd.eventstore.EventStore;
import app.dodb.smd.eventstore.EventStoreConfig;
import app.dodb.smd.serialization.EventTypeResolver;
import app.dodb.smd.serialization.StaticEventTypeResolver;
import app.dodb.smd.serialization.jackson.EventUpcaster;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.node.ObjectNode;

import java.util.Map;

import static app.dodb.smd.api.event.delivery.EventSelector.eventType;
import static java.util.Map.entry;
import static java.util.Map.ofEntries;

@Configuration
public class EventStoreConfiguration {

    static final EventSelector NOT_STORED = eventType(KeepAliveEvent.class, LobbyInfoSetEvent.class);

    static final Map<String, Class<? extends Event>> EVENTS = ofEntries(
        entry("session.created.v1", SessionCreatedEvent.class),
        entry("session.estimation-added.v1", EstimationAddedEvent.class),
        entry("session.estimation-removed.v1", EstimationRemovedEvent.class),
        entry("lobby.auto-join-updated.v1", AutoJoinUpdatedEvent.class),
        entry("lobby.auto-reveal-disabled.v1", AutoRevealDisabledEvent.class),
        entry("lobby.auto-reveal-enabled.v1", AutoRevealEnabledEvent.class),
        entry("lobby.card-back-set.v1", CardBackSetEvent.class),
        entry("lobby.deck-set.v1", DeckSetEvent.class),
        entry("lobby.estimate-cleared.v1", EstimateClearedEvent.class),
        entry("lobby.estimate-set.v1", EstimateSetEvent.class),
        entry("lobby.estimation-completed.v1", EstimationCompletedEvent.class),
        entry("lobby.estimation-started.v1", EstimationStartedEvent.class),
        entry("lobby.created.v2", LobbyCreatedEvent.class),
        entry("lobby.random-tabletop-set.v1", RandomTabletopSetEvent.class),
        entry("lobby.reaction-cleared.v1", ReactionClearedEvent.class),
        entry("lobby.reaction-set.v1", ReactionSetEvent.class),
        entry("lobby.reactions-disabled.v1", ReactionsDisabledEvent.class),
        entry("lobby.reactions-enabled.v1", ReactionsEnabledEvent.class),
        entry("lobby.reveal-cancelled.v1", RevealCancelledEvent.class),
        entry("lobby.reveal-scheduled.v1", RevealScheduledEvent.class),
        entry("lobby.round-timer-set.v1", RoundTimerSetEvent.class),
        entry("lobby.tabletop-set.v1", TabletopSetEvent.class),
        entry("lobby.timer-duration-set.v1", TimerDurationSetEvent.class),
        entry("lobby.trick-throws-disabled.v1", TrickThrowsDisabledEvent.class),
        entry("lobby.trick-throws-enabled.v1", TrickThrowsEnabledEvent.class),
        entry("lobby.user-connected.v1", UserConnectedEvent.class),
        entry("lobby.user-disconnected.v1", UserDisconnectedEvent.class),
        entry("lobby.user-role-set.v1", UserRoleSetEvent.class),
        entry("lobby.username-set.v1", UsernameSetEvent.class)
    );

    @Bean
    public EventTypeResolver eventTypeResolver() {
        return new StaticEventTypeResolver(EVENTS);
    }

    @Bean
    public EventUpcaster lobbyCreatedV1ToV2() {
        return EventUpcaster.transform("lobby.created.v1", "lobby.created.v2", payload -> {
            var configuration = (ObjectNode) payload.get("configuration");
            var tabletop = configuration.get("tabletop").stringValue();
            configuration.putObject("tabletop").put("type", "ONE").put("id", tabletop);
            return payload;
        });
    }

    @Bean(destroyMethod = "close")
    @ConditionalOnBooleanProperty("smd.event-store.enabled")
    public EventStore eventStore(EventStoreConfig config) {
        return new EventStore(config) {
            @Override
            public EventSink inlet() {
                return super.inlet().selecting(NOT_STORED.negate());
            }
        };
    }
}
