package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.AnimationsTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class ClasspathTabletopRepositoryTest {

    private final ClasspathTabletopRepository repository = new ClasspathTabletopRepository();

    @Test
    void offersThemInOrder() {
        assertThat(repository.findAll())
            .extracting(TabletopTO::id)
            .containsExactly("plain", "linen", "oak", "pond", "felt");
    }

    @Test
    void hasADrawingAtEveryAddress() {
        assertThat(repository.findAll()).allSatisfy(tabletop ->
            assertThat(addressesOf(tabletop)).isNotEmpty().allSatisfy(address -> {
                assertThat(address).matches("/tabletops/" + tabletop.id() + "/[a-z-]+\\.svg\\?v=[0-9a-f]{8}");
                var drawing = address.substring(address.lastIndexOf('/') + 1, address.indexOf(".svg"));
                assertThat(repository.findDrawing(tabletop.id(), drawing)).get().asString().startsWith("<svg");
            }));
    }

    @Test
    void hasEveryDrawingForTheSameLooks() {
        assertThat(repository.findAll()).allSatisfy(tabletop -> {
            var alwaysDark = tabletop.surface().light() == null;
            assertThat(alwaysDark).isEqualTo(tabletop.id().equals("felt"));
            if (tabletop.placemat() != null) {
                assertThat(tabletop.placemat().light() == null).isEqualTo(alwaysDark);
            }
            if (tabletop.overlay() != null) {
                assertThat(tabletop.overlay().light() == null).isEqualTo(alwaysDark);
            }
        });
    }

    @Test
    void theFirstHasOnlyASurface() {
        var plain = repository.findAll().getFirst();

        assertThat(plain.name()).isEqualTo("Plain");
        assertThat(plain.placemat()).isNull();
        assertThat(plain.overlay()).isNull();
        assertThat(plain.animations()).isEqualTo(new AnimationsTO(List.of(), null, null));
    }

    @Test
    void theOthersHaveAPlacematAndAnimations() {
        assertThat(repository.findAll().stream().skip(1)).allSatisfy(tabletop -> {
            assertThat(tabletop.placemat().outline()).startsWith("M");
            assertThat(tabletop.animations().ambient()).isNotEmpty();
            assertThat(tabletop.animations().consensus()).isNotNull();
        });
    }

    @Test
    void knowsWhatIsOnAPlacematAndWhatMoves() {
        var pond = repository.findById("pond").orElseThrow();

        assertThat(pond.placemat().text()).isEqualTo("light");
        assertThat(pond.overlay()).isNotNull();
        assertThat(pond.animations()).isEqualTo(new AnimationsTO(List.of("koi", "dragonfly", "rain"), "water-ripple", "koi-school"));
    }

    @Test
    void whenNotOffered() {
        assertThat(repository.findById("../animals")).isEmpty();
        assertThat(repository.findDrawing("../animals", "surface-dark")).isEmpty();
        assertThat(repository.findDrawing("oak", "../animals")).isEmpty();
        assertThat(repository.findDrawing("felt", "surface-light")).isEmpty();
    }

    private static List<String> addressesOf(TabletopTO tabletop) {
        var placemat = tabletop.placemat() == null ? null : new DrawingTO(tabletop.placemat().light(), tabletop.placemat().dark());
        return Stream.of(tabletop.surface(), placemat, tabletop.overlay())
            .filter(Objects::nonNull)
            .flatMap(drawing -> Stream.of(drawing.light() == null ? drawing.dark() : drawing.light(), drawing.dark()))
            .toList();
    }
}
