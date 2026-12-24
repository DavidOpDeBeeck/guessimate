package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

@AcceptanceTest
class StickerTest {

    @Test
    void stick_afterTheReveal_isForEveryoneUntilTheNextRound(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), anna.throwsTheLastCard("5"), ben.reveals())
            .when(anna.sticks("HEART"))
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "ReactionSetEvent", "sessionId": "<table>", "userId": "anna", "emoji": "HEART"}
                }""")
            .when(ben.startsARound())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "ReactionClearedEvent", "sessionId": "<table>", "userId": "anna"}
                }""")
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "EstimationStartedEvent", "sessionId": "<table>", "timer": {"type": "OFF"}}
                }""");
    }
}
