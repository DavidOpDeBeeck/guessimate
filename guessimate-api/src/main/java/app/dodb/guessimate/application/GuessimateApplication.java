package app.dodb.guessimate.application;

import app.dodb.guessimate.application.eventstore.EventStoreConfiguration;
import app.dodb.guessimate.application.observability.ObservabilityConfiguration;
import app.dodb.guessimate.lobby.application.GuessimateLobbyConfiguration;
import app.dodb.guessimate.session.application.GuessimateSessionConfiguration;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootConfiguration
@EnableAutoConfiguration
@EnableScheduling
@Import({
    GuessimateSessionConfiguration.class,
    GuessimateLobbyConfiguration.class,
    EventStoreConfiguration.class,
    ObservabilityConfiguration.class,
})
public class GuessimateApplication {

    static void main(String[] args) {
        SpringApplication.run(GuessimateApplication.class, args);
    }
}
