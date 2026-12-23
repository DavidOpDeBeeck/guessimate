package app.dodb.guessimate.lobby.api.tabletop;

public record TabletopTO(String id, String name, DrawingTO surface, PlacematTO placemat, DrawingTO overlay, AnimationsTO animations) {
}
