package app.dodb.guessimate.session.usecase;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.api.event.EstimationAddedEvent;
import app.dodb.guessimate.session.api.event.SessionEvent;
import app.dodb.guessimate.session.domain.Session;
import app.dodb.guessimate.session.domain.SessionId;
import app.dodb.guessimate.session.domain.SessionState;
import app.dodb.guessimate.session.usecase.stubs.SessionRepositoryStub;
import app.dodb.smd.api.command.Command;
import app.dodb.smd.api.event.Event;
import app.dodb.smd.test.SMDTestExtension;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static org.assertj.core.api.Assertions.assertThat;

@Component
class SessionFixture {

    private final SMDTestExtension smd;
    private final SessionRepositoryStub sessionRepository;

    SessionFixture(SMDTestExtension smd, SessionRepositoryStub sessionRepository) {
        this.smd = smd;
        this.sessionRepository = sessionRepository;
    }

    SessionFixture given(SessionEvent... events) {
        var state = new SessionState(new SessionId(SESSION), new HashSet<>());
        Stream.of(events).forEach(state::apply);
        sessionRepository.stubSession(state.getSessionId(), new Session(state));
        return this;
    }

    <R> Outcome<R> when(Instant now, Command<R> command) {
        smd.stubTimestamp(now);
        return new Outcome<>(smd.send(command), List.copyOf(smd.getEvents()));
    }

    record Outcome<R>(R result, List<Event> events) {

        Outcome<R> expectResult(R expected) {
            assertThat(result).isEqualTo(expected);
            return this;
        }

        Outcome<R> expectEvents(Event... expected) {
            assertThat(events).containsExactly(expected);
            return this;
        }

        Outcome<R> expectEvents(Function<R, List<Event>> expected) {
            assertThat(events).isEqualTo(expected.apply(result));
            return this;
        }

        Outcome<R> expectBadges(EstimationInsight... expected) {
            return expectBadges(Set.of(expected));
        }

        Outcome<R> expectBadges(Set<EstimationInsight> expected) {
            assertThat(events).last().isInstanceOfSatisfying(EstimationAddedEvent.class, round -> assertThat(round.insights()).isEqualTo(expected));
            return this;
        }
    }
}
