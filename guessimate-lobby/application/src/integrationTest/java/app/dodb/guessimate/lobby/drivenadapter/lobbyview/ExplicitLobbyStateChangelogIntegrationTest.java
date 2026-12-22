package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.Countdown;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.session.api.deck.DeckTO;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.hibernate.Session;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs the changelog on lobbies as earlier versions saved them.
 */
@IntegrationTest
class ExplicitLobbyStateChangelogIntegrationTest {

    private static final String CHANGELOG = "db/changelog/03-explicit-lobby-state.sql";

    @Inject
    EntityManager entityManager;

    @Test
    void whileVoting() throws IOException {
        save("""
            {
                "deck": {"name": "sizes", "cards": ["S", "M"]},
                "tabletop": "oak",
                "autoReveal": true,
                "autoJoinRole": "OBSERVER",
                "timerDuration": "FIVE_SECONDS",
                "reactionsEnabled": false,
                "trickThrows": false,
                "previousEstimationId": "a-round-before",
                "timerExpiresAt": "2026-12-22T10:00:00Z",
                "revealAt": "2026-12-22T10:00:03Z",
                "status": "ESTIMATING",
                "users": [
                    {"userId": "b", "username": "Bee", "estimate": "S", "votedAt": "2026-12-22T09:59:00Z", "reaction": null, "role": "ESTIMATOR", "cardBack": "koi"},
                    {"userId": "a", "username": "Ant", "estimate": null, "votedAt": null, "reaction": null, "role": null, "cardBack": null}
                ]
            }
            """);

        assertThat(convert()).isEqualTo(new LobbyData(
            new LobbyConfiguration(new DeckTO("sizes", List.of("S", "M")), "oak", true, AutoJoin.OBSERVER, TimerDuration.FIVE_SECONDS, false, false),
            new Round.Voting(new RoundTimer.Running(Instant.parse("2026-12-22T10:00:00Z")), new Countdown.NotStarted()),
            List.of(new UserData("b", "Bee", "koi"), new UserData("a", "Ant", "classic"))
        ));
    }

    @Test
    void afterRevealing() throws IOException {
        save(aSavedLobby("ESTIMATION_COMPLETED", "\"the-last-round\""));

        assertThat(convert().round()).isEqualTo(new Round.Revealed("the-last-round"));
    }

    @Test
    void whenNothingWasEverChosen_getsTheDefaults() throws IOException {
        save(aSavedLobby("ESTIMATING", "null"));

        assertThat(convert()).isEqualTo(new LobbyData(
            new LobbyConfiguration(new DeckTO("sizes", List.of("S", "M")), "plain", true, AutoJoin.DISABLED, TimerDuration.DISABLED, true, true),
            Round.fresh(),
            List.of()
        ));
    }

    /**
     * Without the fields that were added along the way.
     */
    private static String aSavedLobby(String status, String previousEstimationId) {
        return """
            {
                "deck": {"name": "sizes", "cards": ["S", "M"]},
                "autoReveal": true,
                "autoJoinRole": null,
                "timerDuration": "DISABLED",
                "reactionsEnabled": true,
                "previousEstimationId": %s,
                "timerExpiresAt": null,
                "status": "%s",
                "users": []
            }
            """.formatted(previousEstimationId, status);
    }

    private void save(String data) {
        entityManager.createNativeQuery("INSERT INTO lobby_view (session_id, data) VALUES (:sessionId, CAST(:data AS json))")
            .setParameter("sessionId", SESSION_ID_VALUE)
            .setParameter("data", data)
            .executeUpdate();
    }

    private LobbyData convert() throws IOException {
        var changelog = new ClassPathResource(CHANGELOG).getContentAsString(UTF_8);
        entityManager.unwrap(Session.class).doWork(connection -> {
            try (var statement = connection.createStatement()) {
                statement.execute(changelog);
            }
        });
        return entityManager.find(LobbyView.class, SESSION_ID_VALUE).getData();
    }
}
