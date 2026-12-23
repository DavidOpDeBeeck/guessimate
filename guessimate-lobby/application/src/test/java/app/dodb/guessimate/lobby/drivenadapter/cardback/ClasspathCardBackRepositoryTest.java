package app.dodb.guessimate.lobby.drivenadapter.cardback;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import org.junit.jupiter.api.Test;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;

class ClasspathCardBackRepositoryTest {

    private final ClasspathCardBackRepository repository = new ClasspathCardBackRepository();

    ClasspathCardBackRepositoryTest() throws IOException {
    }

    @Test
    void findAll_everyCardBack_hasADrawing() {
        assertThat(repository.findAll())
            .hasSize(13)
            .allSatisfy(cardBack -> assertThat(repository.findDrawing(cardBack.id())).get().asString().startsWith("<svg"));
    }

    @Test
    void getDefault_isTheFirstOne() {
        assertThat(repository.getDefault()).isEqualTo(new CardBackTO("classic", "Classic"));
        assertThat(repository.findAll()).first().isEqualTo(repository.getDefault());
    }

    @Test
    void find_notOffered_isEmpty() {
        assertThat(repository.findById("../animals")).isEmpty();
        assertThat(repository.findDrawing("../animals")).isEmpty();
    }
}
