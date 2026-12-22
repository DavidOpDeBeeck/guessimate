package app.dodb.guessimate.lobby.api.tabletop;

/**
 * @param alwaysDark it has no light drawing: everyone sees the dark one, with light text on it.
 */
public record TabletopTO(String id, String name, boolean alwaysDark) {
}
