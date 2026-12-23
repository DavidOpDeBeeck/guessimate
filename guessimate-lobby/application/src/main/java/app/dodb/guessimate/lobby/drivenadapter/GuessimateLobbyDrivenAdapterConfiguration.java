package app.dodb.guessimate.lobby.drivenadapter;

import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.spring.EnableSMD;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

import static java.util.concurrent.Executors.newSingleThreadExecutor;

@Configuration
@ComponentScan
@EnableSMD
@EntityScan
@EnableJpaRepositories
public class GuessimateLobbyDrivenAdapterConfiguration {

    public static final String LOBBY_VIEW = "lobby_view";
    public static final String LOBBY_METRICS_VIEW = "lobby_metrics_view";
    public static final String WEB_SOCKET_SENDER = "web_socket_sender";

    @Bean
    @ConditionalOnMissingBean(name = "lobbyDrivenAdapterProcessingGroups")
    public ProcessingGroupsConfigurer lobbyDrivenAdapterProcessingGroups() {
        return spec -> spec
            .processingGroup(LOBBY_VIEW).sync()
            .processingGroup(LOBBY_METRICS_VIEW).sync()
            .processingGroup(WEB_SOCKET_SENDER).async().fireAndForget(newSingleThreadExecutor());
    }
}
