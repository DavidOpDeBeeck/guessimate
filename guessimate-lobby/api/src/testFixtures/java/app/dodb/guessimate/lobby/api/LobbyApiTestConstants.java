package app.dodb.guessimate.lobby.api;

import app.dodb.guessimate.lobby.api.event.AutoJoin;
import app.dodb.guessimate.lobby.api.event.LobbyConfiguration;
import app.dodb.guessimate.lobby.api.event.Player;
import app.dodb.guessimate.lobby.api.event.TimerDuration;
import app.dodb.guessimate.lobby.api.event.Vote;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.ANOTHER_TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.TABLETOP_VALUE;
import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.aLobbyConfiguration;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.aDeckTO;

public class LobbyApiTestConstants {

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
