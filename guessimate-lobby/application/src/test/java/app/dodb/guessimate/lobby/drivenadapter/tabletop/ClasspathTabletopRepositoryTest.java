package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.AnimationTO;
import app.dodb.guessimate.lobby.api.tabletop.AnimationsTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.OverlayTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.Stream;

import static app.dodb.guessimate.lobby.api.tabletop.PlacematText.LIGHT;
import static app.dodb.guessimate.lobby.api.tabletop.PlacematText.LIKE_THE_TABLE;
import static java.util.function.Function.identity;
import static org.assertj.core.api.Assertions.assertThat;

class ClasspathTabletopRepositoryTest {

    private final ClasspathTabletopRepository repository = new ClasspathTabletopRepository();

    @Test
    void findAll_givesThemInOrder() {
        assertThat(repository.findAll())
            .extracting(TabletopTO::id)
            .containsExactly("plain", "linen", "oak", "pond", "felt");
    }

    @Test
    void findAll_everyAddress_hasADrawing() {
        assertThat(repository.findAll()).allSatisfy(tabletop ->
            assertThat(addressesOf(tabletop)).isNotEmpty().allSatisfy(address -> {
                assertThat(address).matches("/tabletops/" + tabletop.id() + "/[a-z-]+\\.svg\\?v=[0-9a-f]{8}");
                var drawing = address.substring(address.lastIndexOf('/') + 1, address.indexOf(".svg"));
                assertThat(repository.findDrawing(tabletop.id(), drawing)).get().asString().startsWith("<svg");
            }));
    }

    @Test
    void findAll_everyTabletop_hasAllDrawingsForTheSameLooks() {
        assertThat(repository.findAll()).allSatisfy(tabletop ->
            assertThat(drawingsOf(tabletop)).hasOnlyElementsOfType(tabletop.id().equals("felt") ? DrawingTO.AlwaysDark.class : DrawingTO.DayAndNight.class));
    }

    @Test
    void findAll_firstOne_hasOnlyASurface() {
        var plain = repository.findAll().getFirst();

        assertThat(plain.name()).isEqualTo("Plain");
        assertThat(plain.placemat()).isEqualTo(new PlacematTO.None());
        assertThat(plain.overlay()).isEqualTo(new OverlayTO.None());
        assertThat(plain.animations()).isEqualTo(new AnimationsTO(List.of(), new AnimationTO.None(), new AnimationTO.None()));
    }

    @Test
    void findAll_theOthers_haveAPlacematAndAnimations() {
        assertThat(repository.findAll().stream().skip(1)).allSatisfy(tabletop -> {
            assertThat(tabletop.placemat()).isInstanceOfSatisfying(PlacematTO.Laid.class, placemat -> assertThat(placemat.outline()).startsWith("M"));
            assertThat(tabletop.animations().ambient()).isNotEmpty();
            assertThat(tabletop.animations().consensus()).isInstanceOf(AnimationTO.Playing.class);
        });
    }

    @Test
    void findById_knowsWhatIsOnAPlacematAndWhatMoves() {
        var pond = repository.findById("pond").orElseThrow();
        var linen = repository.findById("linen").orElseThrow();

        assertThat(pond.placemat()).isInstanceOfSatisfying(PlacematTO.Laid.class, placemat -> assertThat(placemat.text()).isEqualTo(LIGHT));
        assertThat(linen.placemat()).isInstanceOfSatisfying(PlacematTO.Laid.class, placemat -> assertThat(placemat.text()).isEqualTo(LIKE_THE_TABLE));
        assertThat(pond.overlay()).isInstanceOf(OverlayTO.Shown.class);
        assertThat(pond.animations())
            .isEqualTo(new AnimationsTO(List.of("koi", "dragonfly", "rain"), new AnimationTO.Playing("water-ripple"), new AnimationTO.Playing("koi-school")));
    }

    @Test
    void find_notOffered_isEmpty() {
        assertThat(repository.findById("../animals")).isEmpty();
        assertThat(repository.findDrawing("../animals", "surface-dark")).isEmpty();
        assertThat(repository.findDrawing("oak", "../animals")).isEmpty();
        assertThat(repository.findDrawing("felt", "surface-light")).isEmpty();
    }

    private static List<String> addressesOf(TabletopTO tabletop) {
        return drawingsOf(tabletop)
            .flatMap(drawing -> switch (drawing) {
                case DrawingTO.DayAndNight(var light, var dark) -> Stream.of(light, dark);
                case DrawingTO.AlwaysDark(var dark) -> Stream.of(dark);
            })
            .toList();
    }

    private static Stream<DrawingTO> drawingsOf(TabletopTO tabletop) {
        var placemat = tabletop.placemat() instanceof PlacematTO.Laid laid ? Stream.of(laid.drawing()) : Stream.<DrawingTO>empty();
        var overlay = tabletop.overlay() instanceof OverlayTO.Shown(var drawing) ? Stream.of(drawing) : Stream.<DrawingTO>empty();
        return Stream.of(Stream.of(tabletop.surface()), placemat, overlay).flatMap(identity());
    }
}
