package app.dodb.guessimate.lobby.port;

public interface CardBackRepository {

    boolean exists(String id);

    String getDefault();
}
