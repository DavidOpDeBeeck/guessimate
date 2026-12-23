package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;

@AcceptanceTest
class RoundTest {

    @Test
    void reveal_byHand_showsTheCardsToEveryone(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), ben.takesASeat())
            .when(anna.throwsCard("5"))
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "EstimateSetEvent", "sessionId": "<table>", "userId": "anna", "estimate": "5", "trick": "SPIN", "votedAt": "<time>"}
                }""")
            .when(ben.reveals())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {
                    "type": "EstimationCompletedEvent",
                    "sessionId": "<table>",
                    "estimationId": "<id>",
                    "players": [
                      {"userId": "anna", "username": "anna", "cardBack": "classic", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}},
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "vote": {"type": "NOT_VOTED"}}
                    ]
                  }
                }""");
    }

    @Test
    void reveal_twoRounds_areBothInTheHistory(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), ben.takesASeat())
            .given(anna.throwsCard("5"), ben.reveals(), ben.startsARound())
            .given(anna.throwsCard("3"), ben.throwsTheLastCard("3"), ben.reveals())
            .expectHistory("""
                [
                  {
                    "estimationId": "<id>",
                    "timestamp": "<time>",
                    "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                    "estimates": ["5"],
                    "turnout": {"type": "NOT_EVERYONE"},
                    "insights": ["SOLO_VOTE", "CONSENSUS"],
                    "amountOfParticipants": 1,
                    "votesByEstimate": {"5": 1}
                  },
                  {
                    "estimationId": "<id>",
                    "timestamp": "<time>",
                    "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                    "estimates": ["3", "3"],
                    "turnout": {"type": "EVERYONE", "votingTime": "<duration>"},
                    "insights": ["CONSENSUS"],
                    "amountOfParticipants": 2,
                    "votesByEstimate": {"3": 2}
                  }
                ]""");
    }

    @Test
    void reveal_aRound_hasItsOwnAddress(Game game, Person anna) {
        game.given(anna.joins(), anna.takesASeat(), anna.throwsTheLastCard("0"), anna.reveals())
            .expectRoundAtItsOwnAddress("""
                {
                  "estimationId": "<id>",
                  "timestamp": "<time>",
                  "deck": {"name": "Modified Fibonacci", "cards": ["0", "0.5", "1", "2", "3", "5", "8", "13"]},
                  "estimates": ["0"],
                  "turnout": {"type": "EVERYONE", "votingTime": "<duration>"},
                  "insights": ["SOLO_VOTE", "CONSENSUS"],
                  "amountOfParticipants": 1,
                  "votesByEstimate": {"0": 1}
                }""");
    }

    @Test
    void throwCard_lastOne_isRevealedByTheServer(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins())
            .when(anna.throwsCard("5"))
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "EstimateSetEvent", "sessionId": "<table>", "userId": "anna", "estimate": "5", "trick": "SPIN", "votedAt": "<time>"}
                }""")
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "RevealScheduledEvent", "sessionId": "<table>", "revealAt": "<time>"}
                }""")
            .expect(ben, """
                {
                  "by": {"type": "SERVER"},
                  "event": {
                    "type": "EstimationCompletedEvent",
                    "sessionId": "<table>",
                    "estimationId": "<id>",
                    "players": [{"userId": "anna", "username": "anna", "cardBack": "classic", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}}]
                  }
                }""");
    }

    @Test
    void takeTheCardBack_duringTheCountdown_cancelsTheReveal(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), anna.throwsTheLastCard("5"))
            .when(anna.takesTheCardBack())
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "EstimateClearedEvent", "sessionId": "<table>", "userId": "anna"}
                }""")
            .expect(ben, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "RevealCancelledEvent", "sessionId": "<table>"}
                }""");
    }

    @Test
    void throwCard_timerRunsOut_isRevealedByTheServer(Game game, Person anna, Person ben) {
        game.given(anna.joins(), anna.takesASeat(), ben.joins(), ben.takesASeat(), anna.setsTheTimer("FIVE_SECONDS"))
            .when(ben.startsARound())
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "EstimationStartedEvent", "sessionId": "<table>", "timer": {"type": "RUNNING", "expiresAt": "<time>"}}
                }""")
            .when(anna.throwsCard("5"))
            .expect(anna, """
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "EstimateSetEvent", "sessionId": "<table>", "userId": "anna", "estimate": "5", "trick": "SPIN", "votedAt": "<time>"}
                }""")
            .expect(anna, """
                {
                  "by": {"type": "SERVER"},
                  "event": {
                    "type": "EstimationCompletedEvent",
                    "sessionId": "<table>",
                    "estimationId": "<id>",
                    "players": [
                      {"userId": "anna", "username": "anna", "cardBack": "classic", "vote": {"type": "VOTED", "estimate": "5", "votedAt": "<time>"}},
                      {"userId": "ben", "username": "ben", "cardBack": "classic", "vote": {"type": "NOT_VOTED"}}
                    ]
                  }
                }""");
    }
}
