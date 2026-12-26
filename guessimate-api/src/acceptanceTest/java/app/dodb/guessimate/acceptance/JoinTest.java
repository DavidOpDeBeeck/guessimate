package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

import java.net.http.WebSocketHandshakeException;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

@AcceptanceTest
class JoinTest {

    @Test
    void join_newTable_showsItWithItsSettings(Game game, Person anna) {
        game.when(anna.joins())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {
                    "type": "LobbyInfoSetEvent",
                    "sessionId": "<table>",
                    "configuration": {
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "tabletop": {"type": "ONE", "id": "plain"},
                      "autoReveal": true,
                      "autoJoin": "DISABLED",
                      "timerDuration": "DISABLED",
                      "reactionsEnabled": true,
                      "trickThrows": true
                    },
                    "round": {"type": "VOTING", "timer": {"type": "OFF"}, "countdown": {"type": "NOT_STARTED"}},
                    "users": [{"userId": "anna", "username": "anna", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": true}]
                  }
                }""");
    }

    @Test
    void join_someoneIsThere_tellsThem(Game game, Person anna, Person ben) {
        game.given(anna.joins())
            .when(ben.joins())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "UserConnectedEvent", "sessionId": "<table>", "userId": "ben", "username": "ben", "cardBack": "classic"}
                }""");
    }

    @Test
    void join_duringTheCountdownWithATimer_showsBoth(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), anna.setsTheTimer("THIRTY_SECONDS"), anna.throwsTheLastCard("5"))
            .when(ben.joins())
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {
                    "type": "LobbyInfoSetEvent",
                    "sessionId": "<table>",
                    "configuration": {
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "tabletop": {"type": "ONE", "id": "plain"},
                      "autoReveal": true,
                      "autoJoin": "DISABLED",
                      "timerDuration": "THIRTY_SECONDS",
                      "reactionsEnabled": true,
                      "trickThrows": true
                    },
                    "round": {
                      "type": "VOTING",
                      "timer": {"type": "RUNNING", "expiresAt": "<time>"},
                      "countdown": {"type": "RUNNING", "revealAt": "<time>"}
                    },
                    "users": [
                      {
                        "userId": "anna",
                        "username": "anna",
                        "cardBack": "classic",
                        "seat": {"type": "PLAYING", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}},
                        "reaction": {"type": "NONE"},
                        "self": false
                      },
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": true}
                    ]
                  }
                }""");
    }

    @Test
    void join_afterTheReveal_showsTheRoundTheStickerAndWhoWatches(Game game, Person anna, Person ben, Person cleo) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), ben.watches(), anna.throwsTheLastCard("5"), anna.reveals(), ben.sticks("FIRE"))
            .when(cleo.joins())
            .expect(cleo, """
                {
                  "by": {"type": "PERSON", "userId": "cleo"},
                  "event": {
                    "type": "LobbyInfoSetEvent",
                    "sessionId": "<table>",
                    "configuration": {
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "tabletop": {"type": "ONE", "id": "plain"},
                      "autoReveal": true,
                      "autoJoin": "DISABLED",
                      "timerDuration": "DISABLED",
                      "reactionsEnabled": true,
                      "trickThrows": true
                    },
                    "round": {
                      "type": "REVEALED",
                      "estimationId": "<id>",
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "players": [{"userId": "anna", "username": "anna", "cardBack": "classic", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}}]
                    },
                    "users": [
                      {"userId": "anna", "username": "anna", "cardBack": "classic", "seat": {"type": "PLAYING", "vote": {"type": "NOT_VOTED"}}, "reaction": {"type": "NONE"}, "self": false},
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "seat": {"type": "WATCHING"}, "reaction": {"type": "GIVEN", "emoji": "FIRE"}, "self": false},
                      {"userId": "cleo", "username": "cleo", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": true}
                    ]
                  }
                }""");
    }

    @Test
    void join_whileTheTableIsRandom_showsThatItIs(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.choosesARandomTable())
            .when(ben.joins())
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {
                    "type": "LobbyInfoSetEvent",
                    "sessionId": "<table>",
                    "configuration": {
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "tabletop": {"type": "RANDOM", "id": "<tabletop>"},
                      "autoReveal": true,
                      "autoJoin": "DISABLED",
                      "timerDuration": "DISABLED",
                      "reactionsEnabled": true,
                      "trickThrows": true
                    },
                    "round": {"type": "VOTING", "timer": {"type": "OFF"}, "countdown": {"type": "NOT_STARTED"}},
                    "users": [
                      {"userId": "anna", "username": "anna", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": false},
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": true}
                    ]
                  }
                }""");
    }

    @Test
    void join_unknownTable_isRefused(App app) {
        assertThatThrownBy(() -> new Connection(app, "unknown", "anna")).hasCauseInstanceOf(WebSocketHandshakeException.class);
    }
}
