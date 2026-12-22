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
            .allSatisfy(tabletop -> assertThat(repository.findDrawing(tabletop.id(), "dark")).get().asString().startsWith("<svg"));
    }

    @Test
    void hasALightDrawingUnlessAlwaysDark() {
        assertThat(repository.findAll())
            .allSatisfy(tabletop -> assertThat(repository.findDrawing(tabletop.id(), "light").isEmpty()).isEqualTo(tabletop.alwaysDark()));
        assertThat(repository.findAll())
            .filteredOn(TabletopTO::alwaysDark)
            .extracting(TabletopTO::id)
            .containsExactly("night-sky", "felt");
    }

    @Test
    void hasADrawingOfItsPlacesForCards() {
        assertThat(repository.findAll())
            .allSatisfy(tabletop -> assertThat(repository.findDrawing(tabletop.id(), "dark-place").isPresent()).isEqualTo(tabletop.places()));
        assertThat(repository.findAll())
            .filteredOn(tabletop -> !tabletop.places())
            .extracting(TabletopTO::id)
            .containsExactly("plain", "koi-pond");
    }

    @Test
    void hasDrawingsOfWhatMoves() {
        assertThat(repository.findDrawing("marble", "light-gold")).isPresent();
        assertThat(repository.findDrawing("marble", "dark-gold")).isPresent();
        assertThat(repository.findDrawing("koi-pond", "light-pads")).isPresent();
        assertThat(repository.findDrawing("koi-pond", "dark-pads")).isPresent();
    }

    @Test
    void startsWithThePlainOne() {
        assertThat(repository.findAll()).first().isEqualTo(new TabletopTO("plain", "Plain", false, false));
    }

    @Test
    void whenNotOffered() {
        assertThat(repository.findById("../animals")).isEmpty();
        assertThat(repository.findDrawing("../animals", "dark")).isEmpty();
        assertThat(repository.findDrawing("oak", "../animals")).isEmpty();
    }
}
