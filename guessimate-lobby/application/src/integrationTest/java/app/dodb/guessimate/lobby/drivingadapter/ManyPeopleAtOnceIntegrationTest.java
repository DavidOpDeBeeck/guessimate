package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.IntegrationTest;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.event.LobbyStatus;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyData;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyView;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyViewSpringRepository;
import app.dodb.smd.api.command.CommandGateway;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;
import static java.util.concurrent.TimeUnit.SECONDS;
import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED;

/**
 * Commands run on the lobby's own thread, which can't see a transaction of the test, so this one has none.
 */
@IntegrationTest
@Transactional(propagation = NOT_SUPPORTED)
@TestPropertySource(properties = "spring.datasource.hikari.maximum-pool-size=" + ManyPeopleAtOnceIntegrationTest.CONNECTIONS)
class ManyPeopleAtOnceIntegrationTest {

    static final int CONNECTIONS = 3;

    @Inject
    CommandGateway commandGateway;
    @Inject
    LobbyViewSpringRepository repository;

    private List<String> sessionIds = List.of();

    @AfterEach
    void tearDown() {
        repository.deleteAllById(sessionIds);
    }

    @Test
    void inOneLobby() throws Exception {
        connectAllAtOnce(1, 60);
    }

    @Test
    void acrossSeveralLobbies() throws Exception {
        connectAllAtOnce(20, 10);
    }

    private void connectAllAtOnce(int lobbies, int peoplePerLobby) throws Exception {
        sessionIds = IntStream.range(0, lobbies).mapToObj(index -> "crowd-" + index).toList();
        sessionIds.forEach(sessionId -> repository.save(anEmptyLobby(sessionId)));

        var start = new CountDownLatch(1);
        try (var people = Executors.newVirtualThreadPerTaskExecutor()) {
            var connected = sessionIds.stream()
                .flatMap(sessionId -> IntStream.range(0, peoplePerLobby)
                    .mapToObj(index -> new ConnectUserToLobbyCommand(sessionId, sessionId + "-user-" + index, Optional.of("name"), Optional.empty())))
                .map(command -> CompletableFuture.runAsync(() -> {
                    await(start);
                    commandGateway.send(command);
                }, people))
                .toArray(CompletableFuture[]::new);

            start.countDown();
            CompletableFuture.allOf(connected).get(30, SECONDS);
        }

        assertThat(repository.findAllById(sessionIds).stream()
            .collect(toMap(LobbyView::getSessionId, view -> view.getUsers().size())))
            .isEqualTo(sessionIds.stream().collect(toMap(sessionId -> sessionId, _ -> peoplePerLobby)));
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }

    private static LobbyView anEmptyLobby(String sessionId) {
        return new LobbyView(sessionId, new LobbyData.Builder()
            .deck(aDeckTO())
            .autoReveal(true)
            .timerDuration(TimerDuration.DISABLED)
            .reactionsEnabled(true)
            .status(LobbyStatus.ESTIMATING)
            .users(List.of())
            .build());
    }
}
