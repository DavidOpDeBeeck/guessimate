package app.dodb.guessimate.acceptance;

import app.dodb.guessimate.acceptance.Person.Step;
import com.jayway.jsonpath.JsonPath;
import com.jayway.jsonpath.PathNotFoundException;

import java.util.ArrayList;
import java.util.List;

import static app.dodb.guessimate.acceptance.Connection.DEADLINE;
import static app.dodb.guessimate.acceptance.Connection.typeOf;
import static app.dodb.guessimate.acceptance.Json.assertSame;
import static org.awaitility.Awaitility.await;
import static org.skyscreamer.jsonassert.JSONCompareMode.NON_EXTENSIBLE;
import static org.skyscreamer.jsonassert.JSONCompareMode.STRICT;

class Game implements AutoCloseable {

    private final App app;
    private final String table;
    private final List<Person> people = new ArrayList<>();

    Game(App app) {
        this.app = app;
        this.table = app.openTable();
    }

    Person invite(String name) {
        var person = new Person(app, table, name);
        people.add(person);
        return person;
    }

    Game given(Step... steps) {
        for (var step : steps) {
            step.action().run();
            people.stream()
                .filter(Person::isReceiving)
                .forEach(person -> (person == step.person() ? step.theyReceive() : step.othersReceive()).forEach(person::receives));
        }
        return this;
    }

    Game when(Step step) {
        step.action().run();
        return this;
    }

    Game expect(Person person, String message) {
        assertSame(message, hideIdsIn(person.receives(typeOf(message))), STRICT);
        return this;
    }

    Game expectEveryone(String message) {
        people.stream()
            .filter(Person::isReceiving)
            .forEach(person -> expect(person, message));
        return this;
    }

    void expectHistory(String rounds) {
        await().atMost(DEADLINE).untilAsserted(() -> assertSame(rounds, open("/estimations"), NON_EXTENSIBLE));
    }

    void expectRoundAtItsOwnAddress(String round) {
        await().atMost(DEADLINE).ignoreExceptionsInstanceOf(PathNotFoundException.class).untilAsserted(() -> {
            var estimationId = JsonPath.<String>read(open("/estimations"), "$[0].estimationId");
            assertSame(round, open("/estimations/" + estimationId), NON_EXTENSIBLE);
        });
    }

    @Override
    public void close() {
        people.forEach(Person::disconnect);
    }

    private String open(String path) {
        return app.get("/sessions/" + table + path).body();
    }

    private String hideIdsIn(String message) {
        var text = message.replace(table, "<table>");
        for (var person : people) {
            text = person.hideIdsIn(text);
        }
        return text;
    }
}
