package app.dodb.guessimate.session.usecase;

import app.dodb.guessimate.session.api.command.CreateSessionCommand;
import app.dodb.guessimate.session.api.event.SessionCreatedEvent;
import app.dodb.guessimate.session.usecase.stubs.SlugGeneratorStub;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;

@UseCaseTest
class CreateSessionCommandHandlerTest {

    @Inject
    private SessionFixture fixture;
    @Inject
    private SlugGeneratorStub slugGenerator;

    @Test
    void createSessionCommand_createsASessionNamedAfterTheSlug() {
        slugGenerator.stubSlug("happy-tiger-mountain");

        fixture.when(NOON, new CreateSessionCommand())
            .expectResult("happy-tiger-mountain")
            .expectEvents(new SessionCreatedEvent("happy-tiger-mountain"));
    }
}
