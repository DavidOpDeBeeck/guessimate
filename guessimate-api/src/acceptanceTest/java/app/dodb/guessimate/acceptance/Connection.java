package app.dodb.guessimate.acceptance;

import com.jayway.jsonpath.JsonPath;

import java.net.http.WebSocket;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;

import static java.time.Duration.ofSeconds;
import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;

class Connection implements WebSocket.Listener {

    static final Duration DEADLINE = ofSeconds(20);
    private static final String SIGN_OF_LIFE = "KeepAliveEvent";

    private final BlockingQueue<String> inbox = new LinkedBlockingQueue<>();
    private final CompletableFuture<String> userId = new CompletableFuture<>();
    private final StringBuilder partial = new StringBuilder();
    private final WebSocket socket;

    Connection(App app, String table, String username) {
        this.socket = app.connect(table, username, this);
    }

    String userId() {
        return userId.orTimeout(DEADLINE.toSeconds(), SECONDS).join();
    }

    void send(String command) {
        socket.sendText(command, true).join();
    }

    String receive(String type) {
        var giveUpAt = Instant.now().plus(DEADLINE);
        while (true) {
            var message = poll(Duration.between(Instant.now(), giveUpAt))
                .orElseThrow(() -> new AssertionError("got no " + type));
            var received = typeOf(message);
            if (received.equals(type)) {
                return message;
            }
            if (!received.equals(SIGN_OF_LIFE)) {
                throw new AssertionError("got " + received + " instead of " + type);
            }
        }
    }

    void drop() {
        socket.abort();
    }

    @Override
    public CompletionStage<?> onText(WebSocket socket, CharSequence text, boolean last) {
        partial.append(text);
        if (last) {
            var message = partial.toString();
            partial.setLength(0);
            inbox.add(message);
            if (typeOf(message).equals("LobbyInfoSetEvent")) {
                userId.complete(JsonPath.read(message, "$.by.userId"));
            }
        }
        socket.request(1);
        return null;
    }

    static String typeOf(String message) {
        return JsonPath.read(message, "$.event.type");
    }

    private Optional<String> poll(Duration patience) {
        try {
            return Optional.ofNullable(inbox.poll(patience.toMillis(), MILLISECONDS));
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
