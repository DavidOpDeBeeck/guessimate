package app.dodb.guessimate.lobby.api.event;

import app.dodb.guessimate.session.api.deck.DeckTO;

import static java.util.Objects.requireNonNull;

public record LobbyConfiguration(DeckTO deck,
                                 TabletopChoice tabletop,
                                 boolean autoReveal,
                                 AutoJoin autoJoin,
                                 TimerDuration timerDuration,
                                 boolean reactionsEnabled,
                                 boolean trickThrows) {

    public LobbyConfiguration {
        requireNonNull(deck);
        requireNonNull(tabletop);
        requireNonNull(autoJoin);
        requireNonNull(timerDuration);
    }

    public LobbyConfiguration withDeck(DeckTO deck) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withTabletop(TabletopChoice tabletop) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withAutoReveal(boolean autoReveal) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withAutoJoin(AutoJoin autoJoin) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withTimerDuration(TimerDuration timerDuration) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withReactionsEnabled(boolean reactionsEnabled) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }

    public LobbyConfiguration withTrickThrows(boolean trickThrows) {
        return new LobbyConfiguration(deck, tabletop, autoReveal, autoJoin, timerDuration, reactionsEnabled, trickThrows);
    }
}
