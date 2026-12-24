package app.dodb.guessimate.lobby.domain;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class UsernameTest {

    @ParameterizedTest
    @ValueSource(strings = {"", "  "})
    void new_blank_isRefused(String value) {
        assertThatIllegalArgumentException().isThrownBy(() -> new Username(value));
    }

    @Test
    void new_tooLong_isRefused() {
        assertThatIllegalArgumentException().isThrownBy(() -> new Username("abcdefghijklmnopq"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"a", "Player", "abcdefghijklmnop"})
    void limitedFrom_shortEnough_keepsIt(String text) {
        assertThat(Username.limitedFrom(text)).contains(new Username(text));
    }

    @Test
    void limitedFrom_tooLong_keepsTheFirstCharacters() {
        assertThat(Username.limitedFrom("abcdefghijklmnopqrs")).contains(new Username("abcdefghijklmnop"));
    }

    @Test
    void limitedFrom_tooLongWithAnEmojiAtTheEnd_doesNotCutItInHalf() {
        assertThat(Username.limitedFrom("abcdefghijklmno🦊")).contains(new Username("abcdefghijklmno"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", "                 name"})
    void limitedFrom_blankSoFar_isEmpty(String text) {
        assertThat(Username.limitedFrom(text)).isEmpty();
    }
}
