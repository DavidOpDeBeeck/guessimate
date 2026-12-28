package app.dodb.guessimate.lobby.port;

public interface TabletopRepository {

    boolean exists(String id);

    String getDefault();
}
