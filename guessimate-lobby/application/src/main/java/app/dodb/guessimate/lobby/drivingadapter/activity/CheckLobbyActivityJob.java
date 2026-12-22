package app.dodb.guessimate.lobby.drivingadapter.activity;

import app.dodb.guessimate.lobby.api.command.CheckLobbyActivityCommand;
import app.dodb.guessimate.lobby.api.query.FindActiveLobbiesQuery;
import app.dodb.smd.api.command.CommandGateway;
import app.dodb.smd.api.query.QueryGateway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class CheckLobbyActivityJob {

    private static final Logger LOGGER = LoggerFactory.getLogger(CheckLobbyActivityJob.class);

    private final QueryGateway queryGateway;
    private final CommandGateway commandGateway;

    public CheckLobbyActivityJob(QueryGateway queryGateway, CommandGateway commandGateway) {
        this.queryGateway = queryGateway;
        this.commandGateway = commandGateway;
    }

    @Scheduled(cron = "*/15 * * * * *")
    public void schedule() {
        queryGateway.send(new FindActiveLobbiesQuery()).forEach(this::check);
    }

    /**
     * One lobby that fails doesn't keep the others from their keep alive, or their browsers would all reconnect.
     */
    private void check(String sessionId) {
        try {
            commandGateway.send(new CheckLobbyActivityCommand(sessionId));
        } catch (RuntimeException e) {
            LOGGER.warn("Could not check the activity of lobby {}", sessionId, e);
        }
    }
}
