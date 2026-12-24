package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.api.command.WebSocketCommand;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.Round;
import app.dodb.guessimate.lobby.domain.Lobby;
import app.dodb.guessimate.lobby.domain.LobbyState;
import app.dodb.guessimate.lobby.domain.SessionId;
import app.dodb.guessimate.lobby.usecase.stubs.LobbyRepositoryStub;
import app.dodb.smd.api.command.Command;
import app.dodb.smd.api.event.Event;
import app.dodb.smd.test.SMDTestExtension;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.NEW_LOBBY;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static org.assertj.core.api.Assertions.assertThat;

@Component
class LobbyFixture {

    private final SMDTestExtension smd;
    private final LobbyRepositoryStub lobbyRepository;

    LobbyFixture(SMDTestExtension smd, LobbyRepositoryStub lobbyRepository) {
        this.smd = smd;
        this.lobbyRepository = lobbyRepository;
    }

    LobbyFixture given(LobbyEvent... events) {
        var state = new LobbyState(new SessionId(SESSION), NEW_LOBBY, Round.fresh(), List.of());
        Stream.of(events).forEach(state::apply);
        lobbyRepository.stubLobby(state.getSessionId(), new Lobby(state));
        return this;
    }

    Outcome when(Actor.Person person, WebSocketCommand command) {
        return when(person, new UserActionCommand<>(SESSION, command));
    }

    Outcome when(Actor by, Command<Void> command) {
        smd.stubPrincipal(by);
        smd.stubTimestamp(NOON);
        smd.send(command);
        return new Outcome(List.copyOf(smd.getEvents()));
    }

    record Outcome(List<Event> events) {

        void expectEvents(Event... expected) {
            assertThat(events).containsExactly(expected);
        }

        void expectNoEvents() {
            assertThat(events).isEmpty();
        }
    }
}
