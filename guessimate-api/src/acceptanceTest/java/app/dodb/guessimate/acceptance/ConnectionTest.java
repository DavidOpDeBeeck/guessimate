package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

@AcceptanceTest
class ConnectionTest {

    @Test
    void loseConnection_afterThrowingACard_leavesTheCardInTheRound(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), ben.takesASeat(), ben.throwsCard("5"), ben.reveals())
            .when(ben.losesConnection())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "UserDisconnectedEvent", "sessionId": "<table>", "userId": "ben"}
                }""")
            .when(ben.joins())
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {
                    "type": "LobbyInfoSetEvent",
                    "sessionId": "<table>",
                    "configuration": {
                      "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                      "tabletop": "plain",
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
                      "players": [
                        {"userId": "anna", "username": "anna", "cardBack": "classic", "vote": {"type": "NOT_VOTED"}},
                        {"userId": "ben", "username": "ben", "cardBack": "classic", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}}
                      ]
                    },
                    "users": [
                      {"userId": "anna", "username": "anna", "cardBack": "classic", "seat": {"type": "PLAYING", "vote": {"type": "NOT_VOTED"}}, "reaction": {"type": "NONE"}, "self": false},
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "seat": {"type": "UNDECIDED"}, "reaction": {"type": "NONE"}, "self": true}
                    ]
                  }
                }""");
    }

    @Test
    void connectionFails_ofOneOfThem_stillReachesTheOther(Game game, Person anna, Person ben) {
        game.given(anna.joins(), ben.joins(), anna.connectionFails())
            .when(ben.sends("""
                {"type": "SetDeckCommand", "name": "Risk Level"}"""))
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "DeckSetEvent", "sessionId": "<table>", "deck": {"name": "Risk Level", "cards": ["L", "M", "H"]}}
                }""")
            .given(anna.connectionRecovers(), ben.connectionFails())
            .when(anna.sends("""
                {"type": "SetTabletopCommand", "tabletop": "oak"}"""))
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "TabletopSetEvent", "sessionId": "<table>", "tabletop": "oak"}
                }""");
    }

    @Test
    void stayConnected_nothingHappens_hearsThatTheServerIsStillThere(Game game, Person anna) {
        game.given(anna.joins())
            .expect(anna, """
                {
                  "by": {"type": "SERVER"},
                  "event": {"type": "KeepAliveEvent", "sessionId": "<table>"}
                }""");
    }

    @Test
    void stayConnected_anotherTableCannotBeRead_hearsThatTheServerIsStillThere(App app, Game game, Person anna) {
        var another = app.openTable();
        app.breakTable(another);

        game.given(anna.joins())
            .expect(anna, """
                {
                  "by": {"type": "SERVER"},
                  "event": {"type": "KeepAliveEvent", "sessionId": "<table>"}
                }""");

        app.repairTable(another);
    }

    @Test
    void sendSomethingUnreadable_closesTheConnection(Game game, Person anna, Person ben) {
        game.given(anna.joins(), ben.joins())
            .when(anna.sends("unreadable"))
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "UserDisconnectedEvent", "sessionId": "<table>", "userId": "anna"}
                }""");
    }
}
