package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.api.query.FindAllTabletopsQuery;
import app.dodb.guessimate.lobby.api.query.FindTabletopDrawingQuery;
import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import app.dodb.smd.api.query.QueryGateway;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.concurrent.TimeUnit.DAYS;
import static org.springframework.http.CacheControl.maxAge;

@RestController
public class TabletopController {

    private static final MediaType SVG = new MediaType("image", "svg+xml", UTF_8);

    private final QueryGateway queryGateway;

    public TabletopController(QueryGateway queryGateway) {
        this.queryGateway = queryGateway;
    }

    @GetMapping("/tabletops")
    public ResponseEntity<List<TabletopTO>> findAllTabletops() {
        return ResponseEntity.ok(queryGateway.send(new FindAllTabletopsQuery()));
    }

    @GetMapping("/tabletops/{id}/{drawing}.svg")
    public ResponseEntity<String> findDrawing(@PathVariable String id, @PathVariable String drawing) {
        return queryGateway.send(new FindTabletopDrawingQuery(id, drawing))
            .map(svg -> ResponseEntity.ok()
                .contentType(SVG)
                .cacheControl(maxAge(1, DAYS))
                .body(svg))
            .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
