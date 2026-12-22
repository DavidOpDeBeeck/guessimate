package app.dodb.guessimate.lobby.api.tabletop;

/**
 * @param alwaysDark it has no light drawing: everyone sees the dark one, with light text on it.
 * @param places     the place for a card looks different from the rest of the table.
 */
public record TabletopTO(String id, String name, boolean alwaysDark, boolean places) {
}
