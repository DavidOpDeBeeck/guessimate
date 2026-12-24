package app.dodb.guessimate.lobby.usecase;

import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.spring.EnableSMD;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

@Configuration
@ComponentScan
@EnableSMD
public class GuessimateLobbyUseCaseConfiguration {

    public static final String LOBBY_CREATION = "lobby_creation";

    @Bean
    @ConditionalOnMissingBean(name = "lobbyUseCaseProcessingGroups")
    public ProcessingGroupsConfigurer lobbyUseCaseProcessingGroups() {
        return spec -> spec
            .processingGroup(LOBBY_CREATION).sync();
    }
}
