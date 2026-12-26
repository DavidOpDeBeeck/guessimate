package app.dodb.guessimate.acceptance;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

class Person {

    record Step(Runnable action, Person person, List<String> theyReceive, List<String> othersReceive) {
    }

    private final App app;
    private final String table;
    private final String name;
    private final List<String> userIds = new ArrayList<>();
    private Optional<Connection> connection = Optional.empty();
    private boolean receiving;

    Person(App app, String table, String name) {
        this.app = app;
        this.table = table;
        this.name = name;
    }

    Step joins() {
        return new Step(this::connect, this, List.of("LobbyInfoSetEvent"), List.of("UserConnectedEvent"));
    }

    Step losesConnection() {
        return new Step(this::disconnect, this, List.of(), List.of("UserDisconnectedEvent"));
    }

    Step connectionFails() {
        return new Step(() -> {
            app.breakConnection(userIds.getLast());
            receiving = false;
        }, this, List.of(), List.of());
    }

    Step connectionRecovers() {
        return new Step(() -> {
            app.repairConnection(userIds.getLast());
            receiving = true;
        }, this, List.of(), List.of());
    }

    Step takesASeat() {
        return sends("""
            {"type": "SetUserRoleCommand", "role": "ESTIMATOR"}""", "UserRoleSetEvent");
    }

    Step watches() {
        return sends("""
            {"type": "SetUserRoleCommand", "role": "OBSERVER"}""", "UserRoleSetEvent");
    }

    Step throwsCard(String card) {
        return sends(card(card), "EstimateSetEvent");
    }

    Step throwsTheLastCard(String card) {
        return sends(card(card), "EstimateSetEvent", "RevealScheduledEvent");
    }

    Step takesTheCardBack() {
        return sends("""
            {"type": "ClearEstimateCommand"}""", "EstimateClearedEvent");
    }

    Step reveals() {
        return sends("""
            {"type": "CompleteEstimationCommand"}""", "EstimationCompletedEvent");
    }

    Step startsARound() {
        return sends("""
            {"type": "StartEstimationCommand"}""", "EstimationStartedEvent");
    }

    Step sticks(String emoji) {
        return sends("""
            {"type": "SetReactionCommand", "emoji": "%s"}""".formatted(emoji), "ReactionSetEvent");
    }

    Step setsTheTimer(String duration) {
        return sends("""
            {"type": "SetTimerDurationCommand", "timerDuration": "%s"}""".formatted(duration), "TimerDurationSetEvent", "RoundTimerSetEvent");
    }

    Step choosesARandomTable() {
        return sends("""
            {"type": "SetRandomTabletopCommand"}""", "RandomTabletopSetEvent");
    }

    Step sends(String command, String... events) {
        return new Step(() -> connection.orElseThrow().send(command), this, List.of(events), List.of(events));
    }

    private static String card(String card) {
        return """
            {"type": "SetEstimateCommand", "estimate": "%s", "trick": "SPIN"}""".formatted(card);
    }

    boolean isReceiving() {
        return receiving;
    }

    String receives(String type) {
        try {
            return connection.orElseThrow().receive(type);
        } catch (AssertionError e) {
            throw new AssertionError(name + " " + e.getMessage());
        }
    }

    String hideIdsIn(String message) {
        return userIds.stream().reduce(message, (text, userId) -> text.replace(userId, name));
    }

    void disconnect() {
        connection.ifPresent(Connection::drop);
        connection = Optional.empty();
        receiving = false;
    }

    private void connect() {
        var opened = new Connection(app, table, name);
        connection = Optional.of(opened);
        userIds.add(opened.userId());
        receiving = true;
    }
}
