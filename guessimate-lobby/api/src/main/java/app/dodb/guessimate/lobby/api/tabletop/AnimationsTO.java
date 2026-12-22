package app.dodb.guessimate.lobby.api.tabletop;

import java.util.List;

/**
 * The names of animations in the UI. It plays none for a name it doesn't know.
 *
 * @param ambient    now and then one of these, or none when empty.
 * @param cardLanded when your own card lands on your seat, or null.
 * @param consensus  when everyone picked the same card, or null.
 */
public record AnimationsTO(List<String> ambient, String cardLanded, String consensus) {
}
