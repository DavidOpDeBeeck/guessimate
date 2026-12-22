package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.api.command.SetEstimateCommand;
import app.dodb.guessimate.lobby.api.command.TryCompleteEstimationCommand;
import app.dodb.guessimate.lobby.api.command.UserActionCommand;
import app.dodb.smd.api.command.Command;
import app.dodb.smd.api.command.CommandMessage;
import app.dodb.smd.api.command.bus.CommandBusInterceptorChain;
import app.dodb.smd.api.metadata.Metadata;
import app.dodb.smd.api.metadata.principal.SimplePrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static app.dodb.guessimate.lobby.api.LobbyApiTestConstants.USER_ID_VALUE;
import static app.dodb.guessimate.lobby.api.event.Trick.GLIDE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ESTIMATE_VALUE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_ID_VALUE;
import static org.assertj.core.api.Assertions.assertThat;

class SingleThreadPerLobbyInterceptorTest {

    private final SingleThreadPerLobbyInterceptor interceptor = new SingleThreadPerLobbyInterceptor();

    @AfterEach
    void tearDown() {
        interceptor.destroy();
    }

    @Test
    void handlesTimerOnSameThreadAsVotes() {
        var voteThread = threadHandling(new UserActionCommand<>(SESSION_ID_VALUE, USER_ID_VALUE, new SetEstimateCommand(ESTIMATE_VALUE, GLIDE)));
        var timerThread = threadHandling(new TryCompleteEstimationCommand(SESSION_ID_VALUE));

        assertThat(voteThread).isNotSameAs(Thread.currentThread());
        assertThat(timerThread).isSameAs(voteThread);
    }

    private <C extends Command<Void>> Thread threadHandling(C command) {
        var thread = new AtomicReference<Thread>();
        CommandBusInterceptorChain<Void, C> chain = CommandBusInterceptorChain.create(_ -> {
            thread.set(Thread.currentThread());
            return null;
        }, List.of());

        interceptor.intercept(CommandMessage.from(command, new Metadata(SimplePrincipal.create(), Instant.now(), null)), chain);

        return thread.get();
    }
}
