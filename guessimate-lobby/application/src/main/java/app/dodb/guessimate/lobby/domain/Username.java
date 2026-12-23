package app.dodb.guessimate.lobby.domain;

import java.util.Optional;

import static java.util.function.Predicate.not;

public record Username(String value) {

    private static final int MAX_LENGTH = 16;

    public Username {
        if (value.isBlank()) {
            throw new IllegalArgumentException("Username cannot be blank");
        }
        if (value.length() > MAX_LENGTH) {
            throw new IllegalArgumentException("Username cannot be longer than " + MAX_LENGTH + " characters");
        }
    }

    public static Optional<Username> limitedFrom(String text) {
        return Optional.ofNullable(text)
            .map(Username::firstCharacters)
            .filter(not(String::isBlank))
            .map(Username::new);
    }

    private static String firstCharacters(String text) {
        if (text.length() <= MAX_LENGTH) {
            return text;
        }
        boolean cutsEmojiInHalf = Character.isHighSurrogate(text.charAt(MAX_LENGTH - 1));
        return text.substring(0, cutsEmojiInHalf ? MAX_LENGTH - 1 : MAX_LENGTH);
    }
}
