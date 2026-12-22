package app.dodb.guessimate.lobby.api.tabletop;

/**
 * The addresses of a drawing, which change when the drawing does.
 *
 * @param light null when everyone sees the dark one.
 */
public record DrawingTO(String light, String dark) {
}
