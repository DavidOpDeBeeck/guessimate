package app.dodb.guessimate.lobby.api.event;

/**
 * How a card was thrown. A tap is a {@link #GLIDE}.
 */
public enum Trick {
    GLIDE,
    SPIN,
    FLOAT,
    CURVE,
    FLIP,
    SLAM,
    LOOP,
    ZIGZAG,
    BOOMERANG,
    BANK,
    SLINGSHOT,
    COIN,
    DROP,
    WARP
}
