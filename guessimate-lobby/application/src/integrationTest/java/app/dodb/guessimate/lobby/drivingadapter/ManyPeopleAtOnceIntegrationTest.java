package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.application.GuessimateLobbyConfiguration;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyData;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyView;
import app.dodb.guessimate.lobby.drivenadapter.lobbyview.LobbyViewSpringRepository;
import app.dodb.smd.api.command.CommandGateway;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.NEW_LOBBY;
import static java.util.concurrent.TimeUnit.SECONDS;
import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

@EnableAutoConfiguration
@SpringBootTest(classes = GuessimateLobbyConfiguration.class)
@TestPropertySource(properties = {
    "spring.datasource.hikari.maximum-pool-size=" + ManyPeopleAtOnceIntegrationTest.CONNECTIONS,
    "guessimate.sign-of-life=-"
})
class ManyPeopleAtOnceIntegrationTest {

    static final int CONNECTIONS = 3;

    @Inject
    private CommandGateway commandGateway;
    @Inject
    private LobbyViewSpringRepository repository;

    private List<String> sessionIds = List.of();

    @AfterEach
    void tearDown() {
        repository.deleteAllById(sessionIds);
    }

    @Test
    void send_everyoneJoinsOneLobby_nobodyIsLost() throws Exception {
        connectAllAtOnce(1, 60);
    }

    @Test
    void send_everyoneJoinsSeveralLobbies_nobodyIsLost() throws Exception {
        connectAllAtOnce(20, 10);
    }

    private void connectAllAtOnce(int lobbies, int peoplePerLobby) throws Exception {
        sessionIds = IntStream.range(0, lobbies).mapToObj(index -> "crowd-" + index).toList();
        sessionIds.forEach(sessionId -> repository.save(anEmptyLobby(sessionId)));

        var start = new CountDownLatch(1);
        try (var people = Executors.newVirtualThreadPerTaskExecutor()) {
            var connected = sessionIds.stream()
                .flatMap(sessionId -> IntStream.range(0, peoplePerLobby)
                    .mapToObj(index -> new Actor.Person(sessionId + "-user-" + index))
                    .map(person -> CompletableFuture.runAsync(() -> {
                        await(start);
                        commandGateway.send(new ConnectUserToLobbyCommand(sessionId, Optional.of("name"), Optional.empty()), metadata -> metadata.withPrincipal(person));
                    }, people)))
                .toArray(CompletableFuture[]::new);

            start.countDown();
            CompletableFuture.allOf(connected).get(30, SECONDS);
        }

        assertThat(repository.findAllById(sessionIds).stream()
            .collect(toMap(LobbyView::getSessionId, view -> view.getData().users().size())))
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
        return new LobbyView(sessionId, new LobbyData(NEW_LOBBY, Round.fresh(), List.of()));
    }
}
