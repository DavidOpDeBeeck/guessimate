package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.LobbyInfo;
import app.dodb.guessimate.lobby.api.event.UserInfo;
import app.dodb.guessimate.lobby.api.query.FindActiveLobbiesQuery;
import app.dodb.guessimate.lobby.api.query.FindLobbyInfoForUserQuery;
import app.dodb.guessimate.lobby.domain.Lobby;
import app.dodb.guessimate.lobby.domain.LobbyState;
import app.dodb.guessimate.lobby.domain.SessionId;
import app.dodb.guessimate.lobby.domain.User;
import app.dodb.guessimate.lobby.domain.UserId;
import app.dodb.guessimate.lobby.domain.Username;
import app.dodb.guessimate.lobby.port.LobbyQueryRepository;
import app.dodb.guessimate.lobby.port.LobbyRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class LobbyViewJpaRepository implements LobbyRepository, LobbyQueryRepository {

    private final LobbyViewSpringRepository lobbyRepository;

    public LobbyViewJpaRepository(LobbyViewSpringRepository lobbyRepository) {
        this.lobbyRepository = lobbyRepository;
    }

    @Override
    public List<String> find(FindActiveLobbiesQuery query) {
        return lobbyRepository.findActiveSessionIds();
    }

    @Override
    public Optional<LobbyInfo> find(FindLobbyInfoForUserQuery query) {
        return lobbyRepository.findById(query.sessionId())
            .map(view -> new LobbyInfo(
                view.getSessionId(),
                view.getData().configuration(),
                view.getData().round(),
                view.getData().users().stream()
                    .map(user -> new UserInfo(
                        user.userId(),
                        user.username(),
                        user.cardBack(),
                        user.seat(),
                        user.reaction(),
                        user.userId().equals(query.userId())
                    ))
                    .toList()
            ));
    }

    @Override
    public Optional<Lobby> findBySessionId(SessionId sessionId) {
        return lobbyRepository.findById(sessionId.value())
            .map(LobbyViewJpaRepository::toLobby);
    }

    private static Lobby toLobby(LobbyView view) {
        return new Lobby(new LobbyState(
            new SessionId(view.getSessionId()),
            view.getData().configuration(),
            view.getData().round(),
            view.getData().users().stream()
                .map(user -> new User(new UserId(user.userId()), new Username(user.username()), user.cardBack(), user.seat(), user.reaction()))
                .toList()
        ));
    }
}
