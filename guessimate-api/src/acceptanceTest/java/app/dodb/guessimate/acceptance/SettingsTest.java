package app.dodb.guessimate.acceptance;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.stream.Stream;

import static org.junit.jupiter.params.provider.Arguments.arguments;

@AcceptanceTest
class SettingsTest {

    @ParameterizedTest
    @MethodSource
    void change_aSetting_isForEveryone(String command, String event, Game game, Person anna, Person ben) {
        var message = """
            {"by": {"type": "PERSON", "userId": "anna"}, "event": %s}""".formatted(event);

        game.given(anna.joins(), ben.joins())
            .when(anna.sends(command))
            .expectEveryone(message);
    }

    static Stream<Arguments> change_aSetting_isForEveryone() {
        return Stream.of(
            arguments("""
                {"type": "SetUsernameCommand", "username": "Annabel"}""", """
                {"type": "UsernameSetEvent", "sessionId": "<table>", "userId": "anna", "username": "Annabel"}"""),
            arguments("""
                {"type": "SetCardBackCommand", "cardBack": "koi"}""", """
                {"type": "CardBackSetEvent", "sessionId": "<table>", "userId": "anna", "cardBack": "koi"}"""),
            arguments("""
                {"type": "SetUserRoleCommand", "role": "ESTIMATOR"}""", """
                {"type": "UserRoleSetEvent", "sessionId": "<table>", "userId": "anna", "role": "ESTIMATOR"}"""),
            arguments("""
                {"type": "SetUserRoleCommand", "role": "OBSERVER"}""", """
                {"type": "UserRoleSetEvent", "sessionId": "<table>", "userId": "anna", "role": "OBSERVER"}"""),
            arguments("""
                {"type": "SetDeckCommand", "name": "Risk Level"}""", """
                {"type": "DeckSetEvent", "sessionId": "<table>", "deck": {"name": "Risk Level", "cards": ["L", "M", "H"]}}"""),
            arguments("""
                {"type": "SetTabletopCommand", "tabletop": "oak"}""", """
                {"type": "TabletopSetEvent", "sessionId": "<table>", "tabletop": "oak"}"""),
            arguments("""
                {"type": "SetAutoJoinCommand", "autoJoin": "ESTIMATOR"}""", """
                {"type": "AutoJoinUpdatedEvent", "sessionId": "<table>", "autoJoin": "ESTIMATOR"}""")
        );
    }

    @Test
    void changeTheTimer_duringARound_startsItForEveryone(Game game, Person anna, Person ben) {
        game.given(anna.joins(), ben.joins())
            .when(anna.setsTheTimer("THIRTY_SECONDS"))
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "TimerDurationSetEvent", "sessionId": "<table>", "timerDuration": "THIRTY_SECONDS"}
                }""")
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "RoundTimerSetEvent", "sessionId": "<table>", "timer": {"type": "RUNNING", "expiresAt": "<time>"}}
                }""");
    }

    @Test
    void chooseARandomTable_changesItEveryRoundForEveryone(Game game, Person anna, Person ben) {
        game.given(anna.joins(), ben.joins())
            .when(anna.choosesARandomTable())
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "anna"},
                  "event": {"type": "RandomTabletopSetEvent", "sessionId": "<table>", "tabletop": "<tabletop>"}
                }""")
            .when(ben.startsARound())
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "RandomTabletopSetEvent", "sessionId": "<table>", "tabletop": "<tabletop>"}
                }""")
            .expectEveryone("""
                {
                  "by": {"type": "PERSON", "userId": "ben"},
                  "event": {"type": "EstimationStartedEvent", "sessionId": "<table>", "timer": {"type": "OFF"}}
                }""");
    }

    @ParameterizedTest
    @MethodSource
    void turn_aSettingOffAndOnAgain_isForEveryone(String command, String turnedOff, String turnedOn, Game game, Person anna, Person ben) {
        var message = """
            {"by": {"type": "PERSON", "userId": "anna"}, "event": {"type": "%s", "sessionId": "<table>"}}""";

        game.given(anna.joins(), ben.joins())
            .when(anna.sends("""
                {"type": "%s", "enabled": false}""".formatted(command)))
            .expectEveryone(message.formatted(turnedOff))
            .when(anna.sends("""
                {"type": "%s", "enabled": true}""".formatted(command)))
            .expectEveryone(message.formatted(turnedOn));
    }

    static Stream<Arguments> turn_aSettingOffAndOnAgain_isForEveryone() {
        return Stream.of(
            arguments("SetAutoRevealCommand", "AutoRevealDisabledEvent", "AutoRevealEnabledEvent"),
            arguments("SetReactionsEnabledCommand", "ReactionsDisabledEvent", "ReactionsEnabledEvent"),
            arguments("SetTrickThrowsCommand", "TrickThrowsDisabledEvent", "TrickThrowsEnabledEvent")
        );
    }
}
