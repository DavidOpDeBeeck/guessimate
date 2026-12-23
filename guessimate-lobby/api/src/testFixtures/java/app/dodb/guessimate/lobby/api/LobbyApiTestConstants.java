package app.dodb.guessimate.lobby.api;

import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.EstimateClearedEvent;
import app.dodb.guessimate.lobby.api.event.EstimateSetEvent;
import app.dodb.guessimate.lobby.api.event.EstimationCompletedEvent;
import app.dodb.guessimate.lobby.api.event.EstimationStartedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.LobbyCreatedEvent;
import app.dodb.guessimate.lobby.api.event.LobbyEvent;
import app.dodb.guessimate.lobby.api.event.Player;
import app.dodb.guessimate.lobby.api.event.ReactionSetEvent;
import app.dodb.guessimate.lobby.api.event.RevealCancelledEvent;
import app.dodb.guessimate.lobby.api.event.RevealScheduledEvent;
import app.dodb.guessimate.lobby.api.event.RoundTimer;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.UserConnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserDisconnectedEvent;
import app.dodb.guessimate.lobby.api.event.UserRoleSetEvent;
import app.dodb.guessimate.lobby.api.event.Vote;

import java.util.List;

import static app.dodb.guessimate.lobby.api.event.Emoji.THUMBS_UP;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIVE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.THREE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;

public class LobbyApiTestConstants {

    public static final String CLASSIC = "classic";
    public static final String KOI = "koi";
    public static final String PLAIN = "plain";
    public static final String OAK = "oak";

    public static final Actor.Server SERVER = new Actor.Server();
    public static final Actor.Person ANNA = new Actor.Person("anna");
    public static final Actor.Person BEN = new Actor.Person("ben");

    public static final LobbyConfiguration NEW_LOBBY = new LobbyConfiguration(FIBONACCI, PLAIN, true, AutoJoin.DISABLED, TimerDuration.DISABLED, true, true);
    public static final LobbyEvent LOBBY_CREATED = new LobbyCreatedEvent(SESSION, NEW_LOBBY);

    public static final LobbyEvent ANNA_JOINED = new UserConnectedEvent(SESSION, ANNA.userId(), "Anna", CLASSIC);
    public static final LobbyEvent ANNA_PLAYS = new UserRoleSetEvent(SESSION, ANNA.userId(), ESTIMATOR);
    public static final LobbyEvent ANNA_WATCHES = new UserRoleSetEvent(SESSION, ANNA.userId(), OBSERVER);
    public static final LobbyEvent ANNA_VOTED_FIVE = new EstimateSetEvent(SESSION, ANNA.userId(), FIVE, GLIDE, NOON);
    public static final LobbyEvent ANNA_TOOK_THE_CARD_BACK = new EstimateClearedEvent(SESSION, ANNA.userId());
    public static final LobbyEvent ANNA_LIKED_IT = new ReactionSetEvent(SESSION, ANNA.userId(), THUMBS_UP);
    public static final LobbyEvent ANNA_LEFT = new UserDisconnectedEvent(SESSION, ANNA.userId());

    public static final LobbyEvent BEN_JOINED = new UserConnectedEvent(SESSION, BEN.userId(), "Ben", CLASSIC);
    public static final LobbyEvent BEN_PLAYS = new UserRoleSetEvent(SESSION, BEN.userId(), ESTIMATOR);
    public static final LobbyEvent BEN_VOTED_THREE = new EstimateSetEvent(SESSION, BEN.userId(), THREE, GLIDE, NOON);
    public static final LobbyEvent BEN_LEFT = new UserDisconnectedEvent(SESSION, BEN.userId());

    public static final LobbyEvent ROUND_STARTED = new EstimationStartedEvent(SESSION, new RoundTimer.Off());
    public static final LobbyEvent REVEAL_SCHEDULED = new RevealScheduledEvent(SESSION, NOON.plusSeconds(1));
    public static final LobbyEvent REVEAL_CANCELLED = new RevealCancelledEvent(SESSION);
    public static final LobbyEvent ANNA_REVEALED_FIVE = revealed(anna(new Vote.Voted(FIVE, NOON)));

    public static LobbyEvent revealed(Player... players) {
        return new EstimationCompletedEvent(SESSION, ROUND_1, List.of(players));
    }

    public static Player anna(Vote vote) {
        return new Player(ANNA.userId(), "Anna", CLASSIC, vote);
    }

    public static Player ben(Vote vote) {
        return new Player(BEN.userId(), "Ben", CLASSIC, vote);
    }

    public static final String USER_ID_VALUE = "user-id";
    public static final String ANOTHER_USER_ID_VALUE = "another-user-id";
    public static final String USERNAME_VALUE = "username";
    public static final String ANOTHER_USERNAME_VALUE = "anotherUsername";
    public static final String CARD_BACK_VALUE = "classic";
    public static final String ANOTHER_CARD_BACK_VALUE = "koi";
    public static final String TABLETOP_VALUE = "plain";
    public static final String ANOTHER_TABLETOP_VALUE = "oak";

    public static LobbyConfiguration aLobbyConfiguration() {
        return new LobbyConfiguration(aDeckTO(), TABLETOP_VALUE, true, AutoJoin.DISABLED, TimerDuration.DISABLED, true, true);
    }

    public static Player aPlayer(Vote vote) {
        return new Player(USER_ID_VALUE, USERNAME_VALUE, CARD_BACK_VALUE, vote);
    }

    public static Player anotherPlayer(Vote vote) {
        return new Player(ANOTHER_USER_ID_VALUE, ANOTHER_USERNAME_VALUE, CARD_BACK_VALUE, vote);
    }
}
