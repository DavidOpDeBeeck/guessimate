package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.LobbyMetricsTO;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.AutoJoinUpdatedEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealDisabledEvent;
import app.dodb.guessimate.lobby.api.event.AutoRevealEnabledEvent;
import app.dodb.guessimate.lobby.api.event.CardBackSetEvent;
import app.dodb.guessimate.lobby.api.event.DeckSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.ReactionClearedEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.ReactionsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.RoundTimerSetEvent;
import app.dodb.guessimate.lobby.api.event.TabletopSetEvent;
import app.dodb.guessimate.lobby.api.event.TimerDurationSetEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsDisabledEvent;
import app.dodb.guessimate.lobby.api.event.TrickThrowsEnabledEvent;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UsernameSetEvent;
import app.dodb.guessimate.lobby.api.query.FindLobbyMetricsQuery;
import app.dodb.guessimate.lobby.port.LobbyMetricsQueryRepository;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.api.metadata.Metadata;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LEFT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_LIKED_IT;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_PLAYS;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_REVEALED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_TOOK_THE_CARD_BACK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANNA_VOTED_FIVE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.BEN_JOINED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.CLASSIC;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.KOI;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.LOBBY_CREATED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.NEW_LOBBY;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.RANDOM_GAVE_OAK;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_CANCELLED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.REVEAL_SCHEDULED;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ROUND_STARTED;
import static app.dodb.guessimate.lobby.api.event.TimerDuration.THIRTY_SECONDS;
import static app.dodb.guessimate.lobby.drivenadapter.GuessimateLobbyDrivenAdapterConfiguration.LOBBY_METRICS_VIEW;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.T_SHIRT;
import static java.time.Duration.ofDays;
import static java.time.Duration.ofHours;
import static org.assertj.core.api.Assertions.assertThat;

@IntegrationTest
@Import(LobbyMetricsIntegrationTest.TestConfig.class)
class LobbyMetricsIntegrationTest {

    private static final Instant NOW = Instant.now();
    private static final Instant AN_HOUR_AGO = NOW.minus(ofHours(1));
    private static final List<Long> NO_NEW_LOBBIES = List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L);
    private static final List<Long> ONE_NEW_THIS_WEEK = List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L, 1L);

    @Inject
    private EventPublisher eventPublisher;
    @Inject
    private EntityManager entityManager;
    @Inject
    private LobbyMetricsQueryRepository metrics;
    @Inject
    private MeterRegistry meterRegistry;

    static class TestConfig {

        @Bean
        ProcessingGroupsConfigurer lobbyDrivenAdapterProcessingGroups() {
            return spec -> spec
                .processingGroup(LOBBY_METRICS_VIEW).sync()
                .anyProcessingGroup().disabled();
        }
    }

    @Test
    void find_noLobbies_isZeroEverywhere() {
        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(0, 0, 0, 0, NO_NEW_LOBBIES));
    }

    @Test
    void publish_lobbyCreatedEvent_isNotActiveYet() {
        publishAt(NOW, LOBBY_CREATED);

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(0, 0, 0, 0, NO_NEW_LOBBIES));
    }

    @Test
    void publish_userConnectedEvent_makesTheLobbyActive() {
        publishAt(NOW, LOBBY_CREATED, ANNA_JOINED, BEN_JOINED);

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(1, 2, 0, 1, NO_NEW_LOBBIES));
    }

    @Test
    void publish_userDisconnectedEvent_countsThemNoLonger() {
        publishAt(NOW, LOBBY_CREATED, ANNA_JOINED, BEN_JOINED, ANNA_LEFT);

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(1, 1, 0, 1, NO_NEW_LOBBIES));
    }

    @Test
    void publish_estimationCompletedEvent_countsTheRoundAndTheNewLobby() {
        publishAt(NOW, LOBBY_CREATED, ANNA_JOINED, ANNA_REVEALED_FIVE);

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(1, 1, 1, 0, ONE_NEW_THIS_WEEK));
    }

    @Test
    void publish_estimationStartedEvent_isChoosingAgain() {
        publishAt(NOW, LOBBY_CREATED, ANNA_JOINED, ANNA_REVEALED_FIVE, ROUND_STARTED);

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(1, 1, 1, 1, ONE_NEW_THIS_WEEK));
    }

    @Test
    void find_severalLobbies_addsThemUp() {
        publishAt(NOW, LOBBY_CREATED, ANNA_JOINED, ANNA_REVEALED_FIVE, ROUND_STARTED, ANNA_REVEALED_FIVE);
        publishAt(NOW, new LobbyCreatedEvent("another", NEW_LOBBY), new UserConnectedEvent("another", BEN.userId(), "Ben", CLASSIC));

        assertThat(metrics()).isEqualTo(new LobbyMetricsTO(2, 2, 2, 1, ONE_NEW_THIS_WEEK));
    }

    @Test
    void find_lobbiesOfTheLastEightWeeks_countsThemPerSevenDays() {
        lobbyPlayedAgo("just now", ofDays(0));
        lobbyPlayedAgo("almost a week", ofDays(7).minusMinutes(1));
        lobbyPlayedAgo("just over a week", ofDays(7).plusMinutes(1));
        lobbyPlayedAgo("almost eight weeks", ofDays(56).minusMinutes(1));
        lobbyPlayedAgo("too long", ofDays(56).plusMinutes(1));

        assertThat(metrics().newLobbiesPerWeek()).containsExactly(1L, 0L, 0L, 0L, 0L, 0L, 1L, 2L);
    }

    @Test
    void gauges_showTheSameLobbies() {
        publishAt(AN_HOUR_AGO, LOBBY_CREATED, ANNA_JOINED, BEN_JOINED, ANNA_REVEALED_FIVE);
        publishAt(NOW, new LobbyCreatedEvent("abandoned", NEW_LOBBY));

        assertThat(gauge("guessimate.lobbies.active.total")).isEqualTo(1);
        assertThat(gauge("guessimate.lobby.users.connected.total")).isEqualTo(2);
        assertThat(gauge("guessimate.estimations.active.total")).isEqualTo(1);
        assertThat(gauge("guessimate.estimations.completed.total")).isEqualTo(1);
        assertThat(gauge("guessimate.lobbies.abandoned.total")).isEqualTo(1);
        assertThat(gauge("guessimate.lobbies.idle.total")).isEqualTo(1);
    }

    @ParameterizedTest
    @MethodSource
    void publish_signOfLife_isNotIdleAnymore(LobbyEvent event) {
        publishAt(AN_HOUR_AGO, LOBBY_CREATED);

        publishAt(NOW, event);

        assertThat(gauge("guessimate.lobbies.idle.total")).isZero();
    }

    static Stream<LobbyEvent> publish_signOfLife_isNotIdleAnymore() {
        return Stream.of(
            ANNA_JOINED, ANNA_LEFT, ANNA_PLAYS, ANNA_VOTED_FIVE, ANNA_TOOK_THE_CARD_BACK, ANNA_REVEALED_FIVE, ROUND_STARTED,
            new DeckSetEvent(SESSION, T_SHIRT), new TabletopSetEvent(SESSION, OAK), RANDOM_GAVE_OAK,
            new AutoJoinUpdatedEvent(SESSION, AutoJoin.ESTIMATOR), new TimerDurationSetEvent(SESSION, THIRTY_SECONDS),
            new AutoRevealEnabledEvent(SESSION), new AutoRevealDisabledEvent(SESSION),
            new ReactionsEnabledEvent(SESSION), new ReactionsDisabledEvent(SESSION),
            new TrickThrowsEnabledEvent(SESSION), new TrickThrowsDisabledEvent(SESSION)
        );
    }

    @ParameterizedTest
    @MethodSource
    void publish_noSignOfLife_staysIdle(LobbyEvent event) {
        publishAt(AN_HOUR_AGO, LOBBY_CREATED);

        publishAt(NOW, event);

        assertThat(gauge("guessimate.lobbies.idle.total")).isEqualTo(1);
    }

    static Stream<LobbyEvent> publish_noSignOfLife_staysIdle() {
        return Stream.of(
            ANNA_LIKED_IT, new ReactionClearedEvent(SESSION, ANNA.userId()), new CardBackSetEvent(SESSION, ANNA.userId(), KOI),
            new UsernameSetEvent(SESSION, ANNA.userId(), "Annabel"), new RoundTimerSetEvent(SESSION, new RoundTimer.Off()),
            REVEAL_SCHEDULED, REVEAL_CANCELLED, new KeepAliveEvent(SESSION)
        );
    }

    private void lobbyPlayedAgo(String sessionId, Duration ago) {
        publishAt(NOW.minus(ago), new LobbyCreatedEvent(sessionId, NEW_LOBBY), new EstimationCompletedEvent(sessionId, ROUND_1, List.of()));
    }

    private void publishAt(Instant moment, LobbyEvent... events) {
        Stream.of(events).forEach(event -> eventPublisher.publish(event, Metadata.at(moment)));
        entityManager.flush();
        entityManager.clear();
    }

    private LobbyMetricsTO metrics() {
        return metrics.find(new FindLobbyMetricsQuery());
    }

    private double gauge(String name) {
        return meterRegistry.get(name).gauge().value();
    }
}
