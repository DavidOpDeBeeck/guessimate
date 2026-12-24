package app.dodb.guessimate.lobby.domain;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class UsernameTest {

    @ParameterizedTest
    @ValueSource(strings = {"", "  "})
    void cannotBeBlank(String value) {
        assertThatIllegalArgumentException().isThrownBy(() -> new Username(value));
    }

    @Test
    void cannotBeLongerThanMaximumLength() {
        assertThatIllegalArgumentException().isThrownBy(() -> new Username("abcdefghijklmnopq"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"a", "Player", "abcdefghijklmnop"})
    void limitedFrom_keepsTextUpToMaximumLength(String text) {
        assertThat(Username.limitedFrom(text)).contains(new Username(text));
    }

    @Test
    void limitedFrom_whenTooLong_keepsFirstCharacters() {
        assertThat(Username.limitedFrom("abcdefghijklmnopqrs")).contains(new Username("abcdefghijklmnop"));
    }

    @Test
    void limitedFrom_whenTooLong_doesNotCutEmojiInHalf() {
        assertThat(Username.limitedFrom("abcdefghijklmno🦊")).contains(new Username("abcdefghijklmno"));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  ", "                 name"})
    void limitedFrom_whenBlankWithinMaximumLength_isEmpty(String text) {
        assertThat(Username.limitedFrom(text)).isEmpty();
    }
}
