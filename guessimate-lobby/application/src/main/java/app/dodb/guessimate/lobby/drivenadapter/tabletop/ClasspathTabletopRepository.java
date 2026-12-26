package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.AnimationTO;
import app.dodb.guessimate.lobby.api.tabletop.AnimationsTO;
import app.dodb.guessimate.lobby.api.tabletop.DrawingTO;
import app.dodb.guessimate.lobby.api.tabletop.OverlayTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematTO;
import app.dodb.guessimate.lobby.api.tabletop.PlacematText;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.guessimate.lobby.port.TabletopRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import static app.dodb.guessimate.lobby.api.tabletop.PlacematText.LIKE_THE_TABLE;
import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.Optional.ofNullable;

@Component
public class ClasspathTabletopRepository implements TabletopRepository {

    private static final List<String> IDS = List.of("plain", "linen", "oak", "pond", "felt");
    private static final List<String> DRAWINGS = List.of("surface", "placemat", "overlay");
    private static final Pattern OUTLINE = Pattern.compile("<path id=\"outline\" d=\"([^\"]+)\"");

    private final List<TabletopTO> tabletops;
    private final Map<String, Map<String, String>> drawings = new HashMap<>();

    public ClasspathTabletopRepository() {
        this.tabletops = IDS.stream().map(this::load).toList();
    }

    @Override
    public List<TabletopTO> findAll() {
        return tabletops;
    }

    @Override
    public List<String> findAllIdsShuffled() {
        var ids = new ArrayList<>(IDS);
        Collections.shuffle(ids);
        return ids;
    }

    @Override
    public Optional<TabletopTO> findById(String id) {
        return tabletops.stream()
            .filter(tabletop -> tabletop.id().equals(id))
            .findFirst();
    }

    @Override
    public TabletopTO getDefault() {
        return tabletops.getFirst();
    }

    @Override
    public Optional<String> findDrawing(String id, String drawing) {
        return ofNullable(drawings.get(id))
            .map(drawingsOfTabletop -> drawingsOfTabletop.get(drawing));
    }

    private TabletopTO load(String id) {
        requireLightDrawingsToMatchTheDarkOnes(id);
        var description = JsonMapper.shared().readValue(read(id, "tabletop.json").orElseThrow(), Description.class);
        var surface = loadDrawing(id, "surface").orElseThrow(() -> new IllegalStateException("No surface for " + id));
        var placemat = loadDrawing(id, "placemat")
            .<PlacematTO>map(drawing -> new PlacematTO.Laid(drawing, outlineOf(id), description.placematText().orElse(LIKE_THE_TABLE)))
            .orElseGet(PlacematTO.None::new);
        var overlay = loadDrawing(id, "overlay")
            .<OverlayTO>map(OverlayTO.Shown::new)
            .orElseGet(OverlayTO.None::new);
        return new TabletopTO(id, description.name(), surface, placemat, overlay, description.animations().asTO());
    }

    private static void requireLightDrawingsToMatchTheDarkOnes(String id) {
        var light = findDrawingsFor("light", id);
        var dark = findDrawingsFor("dark", id);
        if (!light.isEmpty() && !light.equals(dark)) {
            throw new IllegalStateException("The light drawings of %s are %s, but the dark ones %s".formatted(id, light, dark));
        }
    }

    private static List<String> findDrawingsFor(String look, String id) {
        return DRAWINGS.stream()
            .filter(drawing -> read(id, drawing + "-" + look + ".svg").isPresent())
            .toList();
    }

    private Optional<DrawingTO> loadDrawing(String id, String name) {
        var light = loadAddress(id, name + "-light");
        return loadAddress(id, name + "-dark")
            .map(dark -> light
                .<DrawingTO>map(address -> new DrawingTO.DayAndNight(address, dark))
                .orElseGet(() -> new DrawingTO.AlwaysDark(dark)));
    }

    private Optional<String> loadAddress(String id, String drawing) {
        return read(id, drawing + ".svg").map(svg -> {
            drawings.computeIfAbsent(id, _ -> new HashMap<>()).put(drawing, svg);
            return "/tabletops/%s/%s.svg?v=%08x".formatted(id, drawing, svg.hashCode());
        });
    }

    private String outlineOf(String id) {
        var outline = OUTLINE.matcher(drawings.get(id).get("placemat-dark"));
        if (!outline.find()) {
            throw new IllegalStateException("No outline in the placemat of " + id);
        }
        return outline.group(1);
    }

    private static Optional<String> read(String id, String file) {
        var resource = new ClassPathResource("tabletops/" + id + "/" + file);
        if (!resource.exists()) {
            return Optional.empty();
        }
        try {
            return Optional.of(resource.getContentAsString(UTF_8));
        } catch (IOException e) {
            throw new IllegalStateException("Can't read " + resource.getPath(), e);
        }
    }

    private record Description(String name, Optional<PlacematText> placematText, Animations animations) {
    }

    private record Animations(List<String> ambient, Optional<String> cardLanded, Optional<String> consensus) {

        AnimationsTO asTO() {
            return new AnimationsTO(ambient, animation(cardLanded), animation(consensus));
        }

        private static AnimationTO animation(Optional<String> name) {
            return name.<AnimationTO>map(AnimationTO.Playing::new).orElseGet(AnimationTO.None::new);
        }
    }
}
