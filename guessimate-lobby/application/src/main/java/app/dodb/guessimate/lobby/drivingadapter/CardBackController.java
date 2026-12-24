package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import app.dodb.guessimate.lobby.api.query.FindAllCardBacksQuery;
import app.dodb.guessimate.lobby.api.query.FindCardBackDrawingQuery;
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
public class CardBackController {

    private static final MediaType SVG = new MediaType("image", "svg+xml", UTF_8);

    private final QueryGateway queryGateway;

    public CardBackController(QueryGateway queryGateway) {
        this.queryGateway = queryGateway;
    }

    @GetMapping("/card-backs")
    public ResponseEntity<List<CardBackTO>> findAllCardBacks() {
        return ResponseEntity.ok(queryGateway.send(new FindAllCardBacksQuery()));
    }

    @GetMapping("/card-backs/{id}.svg")
    public ResponseEntity<String> findDrawing(@PathVariable String id) {
        return queryGateway.send(new FindCardBackDrawingQuery(id))
            .map(drawing -> ResponseEntity.ok()
                .contentType(SVG)
                .cacheControl(maxAge(1, DAYS))
                .body(drawing))
            .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
