package app.dodb.guessimate.lobby.drivenadapter.lobbymetricsview;

import app.dodb.guessimate.lobby.api.LobbyMetricsTO;
import app.dodb.guessimate.lobby.api.query.FindLobbyMetricsQuery;
import app.dodb.guessimate.lobby.port.LobbyMetricsQueryRepository;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;

import static java.util.stream.Collectors.toMap;

@Component
public class LobbyMetricsViewJpaRepository implements LobbyMetricsQueryRepository {

    private static final int WEEKS = 8;

    private final LobbyMetricsViewSpringRepository repository;

    public LobbyMetricsViewJpaRepository(LobbyMetricsViewSpringRepository repository) {
        this.repository = repository;
    }

    @Override
    public LobbyMetricsTO find(FindLobbyMetricsQuery query) {
        var totals = repository.findTotals();
        return new LobbyMetricsTO(
            totals.activeLobbies(),
            totals.connectedUsers(),
            totals.completedEstimations(),
            totals.choosingLobbies(),
            findNewLobbiesPerWeek()
        );
    }

    private List<Long> findNewLobbiesPerWeek() {
        var now = Instant.now().toEpochMilli() / 1000.0;
        var lobbiesByWeeksAgo = repository.countNewLobbiesByWeeksAgo(now, WEEKS).stream()
            .collect(toMap(WeekCount::getWeeksAgo, WeekCount::getLobbies));
        return IntStream.range(0, WEEKS)
            .mapToObj(week -> lobbiesByWeeksAgo.getOrDefault(WEEKS - 1 - week, 0L))
            .toList();
    }

    public record Totals(long activeLobbies, long connectedUsers, long completedEstimations, long choosingLobbies) {
    }

    public interface WeekCount {

        int getWeeksAgo();

        long getLobbies();
    }
}
