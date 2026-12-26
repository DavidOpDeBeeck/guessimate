package app.dodb.guessimate.lobby.drivenadapter.tabletop;

import app.dodb.guessimate.lobby.api.tabletop.TabletopTO;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class ClasspathTabletopRepositoryTest {

    private static final int OFTEN = 200;

    private final ClasspathTabletopRepository tabletops = new ClasspathTabletopRepository();
    private final List<String> ids = tabletops.findAll().stream().map(TabletopTO::id).toList();

    @Test
    void findAllIdsShuffled_always_hasEveryTableOnce() {
        assertThat(tabletops.findAllIdsShuffled()).containsExactlyInAnyOrderElementsOf(ids);
    }

    @Test
    void findAllIdsShuffled_often_startsWithEachOfThem() {
        var first = Stream.generate(tabletops::findAllIdsShuffled).limit(OFTEN).map(List::getFirst);

        assertThat(first).containsAll(ids);
    }
}
