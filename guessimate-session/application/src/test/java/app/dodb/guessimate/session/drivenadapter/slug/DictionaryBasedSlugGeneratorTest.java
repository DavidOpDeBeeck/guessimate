package app.dodb.guessimate.session.drivenadapter.slug;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;

class DictionaryBasedSlugGeneratorTest {

    @Test
    void generateSlug_joinsWordsWithDashes() throws IOException {
        var generator = new DictionaryBasedSlugGenerator(new ClassPathResource("adjectives.txt"), new ClassPathResource("nouns.txt"));

        assertThat(generator.generateSlug()).matches("([A-Za-z]+-){2,}[A-Za-z]+");
    }
}
