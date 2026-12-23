package app.dodb.guessimate.acceptance;

import app.dodb.guessimate.application.GuessimateApplication;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import static java.lang.annotation.ElementType.TYPE;
import static java.lang.annotation.RetentionPolicy.RUNTIME;
import static org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT;

@Target(TYPE)
@Retention(RUNTIME)
@ActiveProfiles("acceptance")
@SpringBootTest(classes = GuessimateApplication.class, webEnvironment = RANDOM_PORT)
@ExtendWith(GameResolver.class)
public @interface AcceptanceTest {
}
