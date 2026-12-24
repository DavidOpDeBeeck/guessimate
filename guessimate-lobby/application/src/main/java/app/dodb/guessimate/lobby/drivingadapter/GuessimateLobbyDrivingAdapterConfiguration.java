package app.dodb.guessimate.lobby.drivingadapter;

import app.dodb.guessimate.lobby.api.Actor;
import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.api.metadata.principal.PrincipalProvider;
import app.dodb.smd.spring.EnableSMD;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@ComponentScan
@EnableScheduling
@EnableSMD
public class GuessimateLobbyDrivingAdapterConfiguration {

    public static final String ESTIMATION_TIMER_PROCESS_MANAGER = "estimation_timer_process_manager";

    @Bean
    @ConditionalOnMissingBean(name = "lobbyDrivingAdapterProcessingGroups")
    public ProcessingGroupsConfigurer lobbyDrivingAdapterProcessingGroups() {
        return spec -> spec
            .processingGroup(ESTIMATION_TIMER_PROCESS_MANAGER).sync();
    }

    @Bean
    public PrincipalProvider principalProvider() {
        return Actor.Server::new;
    }
}
