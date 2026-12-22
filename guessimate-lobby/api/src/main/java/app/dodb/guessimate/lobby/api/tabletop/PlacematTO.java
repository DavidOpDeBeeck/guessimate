package app.dodb.guessimate.lobby.api.tabletop;

/**
 * @param light   the address of its drawing, or null when everyone sees the dark one.
 * @param dark    the address of its drawing.
 * @param outline its edge, as an SVG path around a card of 100 by 140.
 * @param text    {@code light} when the text on it is light, or null when it's the same as on the rest of the table.
 */
public record PlacematTO(String light, String dark, String outline, String text) {
}
