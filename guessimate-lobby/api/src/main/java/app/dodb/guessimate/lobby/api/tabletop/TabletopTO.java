package app.dodb.guessimate.lobby.api.tabletop;

/**
 * @param surface    the table itself.
 * @param placemat   what a card goes on, or null when there's nothing under it.
 * @param overlay    lies at the edge, over anything that moves, when the cards leave room for it. Or null.
 * @param animations what moves on it.
 */
public record TabletopTO(String id, String name, DrawingTO surface, PlacematTO placemat, DrawingTO overlay, AnimationsTO animations) {
}
