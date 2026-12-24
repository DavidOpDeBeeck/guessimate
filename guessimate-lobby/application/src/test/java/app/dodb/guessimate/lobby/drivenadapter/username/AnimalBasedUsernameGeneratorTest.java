package app.dodb.guessimate.lobby.drivenadapter.username;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.util.stream.Stream;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;

class AnimalBasedUsernameGeneratorTest {

    @Test
    void generate_givesOneOfTheAnimals() throws IOException {
        var animals = new ByteArrayResource("Otter\nBadger".getBytes(UTF_8));

        assertThat(new AnimalBasedUsernameGenerator(animals).generate().value()).isIn("Otter", "Badger");
    }

    @Test
    void generate_withOurAnimals_doesNotAlwaysGiveTheSame() throws IOException {
        var generator = new AnimalBasedUsernameGenerator(new ClassPathResource("animals.txt"));

        assertThat(Stream.generate(generator::generate).limit(50).distinct().count()).isGreaterThan(5);
    }
}
