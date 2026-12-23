package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

@AcceptanceTest
class ConnectionTest {

    @Test
    void loseConnection_whileSomeoneIsThere_tellsThem(Game game, Person anna, Person ben) {
        game.given(anna.joins(), ben.joins())
            .when(ben.losesConnection())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "UserDisconnectedEvent", "sessionId": "<table>", "userId": "ben"}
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
