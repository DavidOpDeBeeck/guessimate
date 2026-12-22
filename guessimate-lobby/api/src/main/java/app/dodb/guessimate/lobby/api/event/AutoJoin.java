package app.dodb.guessimate.lobby.api.event;

/**
 * What someone who connects does before they've chosen.
 */
public enum AutoJoin {
    DISABLED,
    ESTIMATOR,
    OBSERVER
}
