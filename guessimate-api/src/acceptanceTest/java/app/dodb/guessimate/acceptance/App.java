package app.dodb.guessimate.acceptance;

import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContextManager;
import com.jayway.jsonpath.JsonPath;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.WebSocketSessionDecorator;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.WebSocket;

import static java.net.http.HttpRequest.BodyPublishers.noBody;
import static java.net.http.HttpResponse.BodyHandlers.ofString;

record App(int port, WebSocketContextManager connections, JdbcTemplate database) {

    private static final HttpClient HTTP = HttpClient.newHttpClient();

    String openTable() {
        return JsonPath.read(send(HttpRequest.newBuilder(address("http", "/sessions")).POST(noBody()).build()).body(), "$.sessionId");
    }

    HttpResponse<String> get(String path) {
        return send(HttpRequest.newBuilder(address("http", path)).build());
    }

    WebSocket connect(String table, String username, WebSocket.Listener listener) {
        return HTTP.newWebSocketBuilder().buildAsync(address("ws", "/ws/lobby/" + table + "?username=" + username), listener).join();
    }

    void breakConnection(String userId) {
        connections.addSession(new BrokenConnection(connections.getContextByUserId(userId).orElseThrow().webSocketSession()));
    }

    void repairConnection(String userId) {
        connections.addSession(((BrokenConnection) connections.getContextByUserId(userId).orElseThrow().webSocketSession()).getDelegate());
    }

    void breakTable(String table) {
        setUsers(table, "[\"unreadable\"]");
    }

    void repairTable(String table) {
        setUsers(table, "[]");
    }

    private void setUsers(String table, String users) {
        database.update("UPDATE lobby_view SET data = jsonb_set(data::jsonb, '{users}', ?::jsonb) WHERE session_id = ?", users, table);
    }

    private URI address(String scheme, String path) {
        return URI.create(scheme + "://localhost:" + port + path);
    }

    private static HttpResponse<String> send(HttpRequest request) {
        return HTTP.sendAsync(request, ofString()).join();
    }

    private static final class BrokenConnection extends WebSocketSessionDecorator {

        private BrokenConnection(WebSocketSession delegate) {
            super(delegate);
        }

        @Override
        public void sendMessage(WebSocketMessage<?> message) {
            throw new IllegalStateException("broken");
        }
    }
}
