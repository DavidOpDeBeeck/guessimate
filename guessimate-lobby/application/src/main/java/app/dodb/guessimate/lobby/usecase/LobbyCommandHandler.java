package app.dodb.guessimate.lobby.usecase;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.guessimate.lobby.api.command.SetTrickThrowsCommand;
import app.dodb.guessimate.lobby.api.event.LobbyInfoSetEvent;
import app.dodb.guessimate.lobby.api.command.CheckLobbyActivityCommand;
import app.dodb.guessimate.lobby.api.command.ClearEstimateCommand;
import app.dodb.guessimate.lobby.api.command.CompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.ConnectUserToLobbyCommand;
import app.dodb.guessimate.lobby.api.command.DisconnectUserFromLobbyCommand;
import app.dodb.guessimate.lobby.api.command.SetAutoJoinCommand;
import app.dodb.guessimate.lobby.api.command.SetAutoRevealCommand;
import app.dodb.guessimate.lobby.api.command.SetCardBackCommand;
import app.dodb.guessimate.lobby.api.command.SetDeckCommand;
import app.dodb.guessimate.lobby.api.command.SetEstimateCommand;
import app.dodb.guessimate.lobby.api.command.SetReactionCommand;
import app.dodb.guessimate.lobby.api.command.SetReactionsEnabledCommand;
import app.dodb.guessimate.lobby.api.command.SetTabletopCommand;
import app.dodb.guessimate.lobby.api.command.SetTimerDurationCommand;
import app.dodb.guessimate.lobby.api.command.SetUserRoleCommand;
import app.dodb.guessimate.lobby.api.command.SetUsernameCommand;
import app.dodb.guessimate.lobby.api.command.StartEstimationCommand;
import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.guessimate.lobby.domain.EstimationId;
import app.dodb.guessimate.lobby.domain.Lobby;
import app.dodb.guessimate.lobby.domain.SessionId;
import app.dodb.guessimate.lobby.domain.UserId;
import app.dodb.guessimate.lobby.port.CardBackRepository;
import app.dodb.guessimate.lobby.port.LobbyRepository;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import app.dodb.guessimate.lobby.port.UserConnectivityChecker;
import app.dodb.guessimate.lobby.port.UsernameGenerator;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.guessimate.session.api.query.FindDeckByNameQuery;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.command.CommandHandler;
import app.dodb.smd.api.event.EventPublisher;
import app.dodb.smd.api.metadata.time.TimeProvider;
import app.dodb.smd.api.query.QueryGateway;
import org.apache.logging.log4j.util.Strings;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Optional;
import java.util.function.Consumer;
import java.util.function.Function;

import static java.util.stream.Collectors.toSet;


@Component
public class LobbyCommandHandler {

    private static final int MAX_USERNAME_LENGTH = 16;

    private final QueryGateway queryGateway;
    private final CommandGateway commandGateway;
    private final EventPublisher eventPublisher;
    private final LobbyRepository lobbyRepository;
    private final UsernameGenerator usernameGenerator;
    private final CardBackRepository cardBackRepository;
    private final TabletopRepository tabletopRepository;
    private final TimeProvider timeProvider;
    private final UserConnectivityChecker userConnectivityChecker;

    public LobbyCommandHandler(QueryGateway queryGateway,
                               CommandGateway commandGateway,
                               EventPublisher eventPublisher,
                               LobbyRepository lobbyRepository,
                               UsernameGenerator usernameGenerator,
                               CardBackRepository cardBackRepository,
                               TabletopRepository tabletopRepository,
                               TimeProvider timeProvider,
                               UserConnectivityChecker userConnectivityChecker) {
        this.queryGateway = queryGateway;
        this.commandGateway = commandGateway;
        this.eventPublisher = eventPublisher;
        this.lobbyRepository = lobbyRepository;
        this.usernameGenerator = usernameGenerator;
        this.cardBackRepository = cardBackRepository;
        this.tabletopRepository = tabletopRepository;
        this.timeProvider = timeProvider;
        this.userConnectivityChecker = userConnectivityChecker;
    }

    @CommandHandler
    public void handle(ConnectUserToLobbyCommand command, Actor.Person person) {
        var userId = new UserId(person.userId());
        var sessionId = new SessionId(command.sessionId());
        LobbyInfoSetEvent snapshot = doWithLobby(
            sessionId,
            lobby -> lobby.connect(userId, determineUsername(command), determineCardBack(command)),
            lobby -> lobby.snapshotFor(userId)
        );
        eventPublisher.publish(snapshot);
    }

    @CommandHandler
    public void handle(DisconnectUserFromLobbyCommand command, Actor.Person person) {
        var userId = new UserId(person.userId());
        var sessionId = new SessionId(command.sessionId());
        doWithLobby(sessionId, lobby -> lobby.disconnect(userId));
    }

    @CommandHandler
    public void handle(UserActionCommand<?> command, Actor.Person person) {
        var userId = new UserId(person.userId());
        var sessionId = new SessionId(command.sessionId());
        doWithLobby(sessionId, lobby -> {
            Instant now = timeProvider.now();
            switch (command.command()) {
                case SetUserRoleCommand(var role) -> lobby.setUserRole(userId, role);
                case SetUsernameCommand(var username) -> limitUsername(username).ifPresent(name -> lobby.setUserName(userId, name));
                case SetCardBackCommand(var cardBack) -> cardBackRepository.findById(cardBack).ifPresent(found -> lobby.setCardBack(userId, found.id()));
                case SetEstimateCommand(var estimate, var trick) -> lobby.setEstimate(userId, estimate, trick, now);
                case ClearEstimateCommand() -> lobby.clearEstimate(userId);
                case SetDeckCommand(var name) -> queryGateway.send(new FindDeckByNameQuery(name)).ifPresent(lobby::setDeck);
                case SetTabletopCommand(var tabletop) -> tabletopRepository.findById(tabletop).ifPresent(found -> lobby.setTabletop(found.id()));
                case SetAutoRevealCommand(var enabled) -> lobby.setAutoReveal(enabled);
                case SetAutoJoinCommand(var autoJoin) -> lobby.setAutoJoin(autoJoin);
                case SetTimerDurationCommand(var timerDuration) -> lobby.setTimerDuration(timerDuration, now);
                case SetReactionsEnabledCommand(var enabled) -> lobby.setReactionsEnabled(enabled);
                case SetTrickThrowsCommand(var enabled) -> lobby.setTrickThrows(enabled);
                case SetReactionCommand(var reaction) -> lobby.setReaction(userId, reaction);
                case StartEstimationCommand() -> lobby.startEstimation(now);
                case CompleteEstimationCommand() -> completeEstimation(lobby);
            }
        });
    }

    @CommandHandler
    public void handle(TryCompleteEstimationCommand command) {
        var sessionId = new SessionId(command.sessionId());
        doWithLobby(sessionId, _ -> {
        });
    }

    @CommandHandler
    public void handle(CheckLobbyActivityCommand command) {
        var sessionId = new SessionId(command.sessionId());
        doWithLobby(sessionId, lobby -> {
            var connectedUserIds = lobby.userIds().stream()
                .filter(userConnectivityChecker::isConnected)
                .collect(toSet());
            lobby.checkActivity(connectedUserIds);
        });
    }

    private void doWithLobby(SessionId sessionId, Consumer<Lobby> consumer) {
        doWithLobby(sessionId, consumer, lobby -> null);
    }

    private <T> T doWithLobby(SessionId sessionId, Consumer<Lobby> consumer, Function<Lobby, T> resultProvider) {
        var lobby = lobbyRepository.findBySessionId(sessionId).orElseThrow();
        consumer.accept(lobby);
        if (lobby.checkReveal(timeProvider.now())) {
            completeEstimation(lobby);
        }
        T result = resultProvider.apply(lobby);
        lobby.consumeEvents().forEach(eventPublisher::publish);
        return result;
    }

    /**
     * The session keeps the estimation, and gives it the ID the lobby refers to it by.
     */
    private void completeEstimation(Lobby lobby) {
        lobby.votes().ifPresent(votes -> {
            var estimationId = commandGateway.send(new AddEstimationCommand(lobby.sessionId(), votes.deck(), votes.estimates(), votes.votingTime()));
            lobby.completeEstimation(new EstimationId(estimationId), votes);
        });
    }

    private String determineUsername(ConnectUserToLobbyCommand command) {
        return command.username()
            .flatMap(LobbyCommandHandler::limitUsername)
            .orElseGet(usernameGenerator::generate);
    }

    private String determineCardBack(ConnectUserToLobbyCommand command) {
        return command.cardBack()
            .flatMap(cardBackRepository::findById)
            .orElseGet(cardBackRepository::getDefault)
            .id();
    }

    private static Optional<String> limitUsername(String username) {
        return Optional.ofNullable(username)
            .map(LobbyCommandHandler::firstCharacters)
            .filter(Strings::isNotBlank);
    }

    private static String firstCharacters(String username) {
        if (username.length() <= MAX_USERNAME_LENGTH) {
            return username;
        }
        // an emoji takes two characters, and half of one can't be saved or sent
        boolean cutsEmojiInHalf = Character.isHighSurrogate(username.charAt(MAX_USERNAME_LENGTH - 1));
        return username.substring(0, cutsEmojiInHalf ? MAX_USERNAME_LENGTH - 1 : MAX_USERNAME_LENGTH);
    }
}
