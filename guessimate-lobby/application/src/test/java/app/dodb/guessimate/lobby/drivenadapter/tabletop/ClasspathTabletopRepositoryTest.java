package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import org.junit.jupiter.api.Test;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;

class ClasspathTabletopRepositoryTest {

    private final ClasspathTabletopRepository repository = new ClasspathTabletopRepository();

    ClasspathTabletopRepositoryTest() throws IOException {
    }

    @Test
    void hasADarkDrawingForEveryTable() {
        assertThat(repository.findAll())
            .hasSize(8)
            .allSatisfy(tabletop -> assertThat(repository.findDrawing(tabletop.id(), true)).get().asString().startsWith("<svg"));
    }

    @Test
    void hasALightDrawingUnlessAlwaysDark() {
        assertThat(repository.findAll())
            .allSatisfy(tabletop -> assertThat(repository.findDrawing(tabletop.id(), false).isEmpty()).isEqualTo(tabletop.alwaysDark()));
        assertThat(repository.findAll())
            .filteredOn(TabletopTO::alwaysDark)
            .extracting(TabletopTO::id)
            .containsExactly("night-sky", "felt");
    }

    @Test
    void startsWithThePlainOne() {
        assertThat(repository.findAll()).first().isEqualTo(new TabletopTO("plain", "Plain", false));
    }

    @Test
    void whenNotOffered() {
        assertThat(repository.findById("../animals")).isEmpty();
        assertThat(repository.findDrawing("../animals", true)).isEmpty();
        assertThat(repository.findDrawing("../animals", false)).isEmpty();
    }
}
