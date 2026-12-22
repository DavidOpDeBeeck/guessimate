package app.dodb.guessimate.session.drivenadapter;

import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.spring.EnableSMD;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@Configuration
@ComponentScan
@EnableSMD
@EnableJpaRepositories
@EntityScan
public class GuessimateDrivenAdapterConfiguration {

    public static final String SESSION_VIEW = "session_view";

    @Bean
    @ConditionalOnMissingBean(name = "sessionDrivenAdapterProcessingGroups")
    public ProcessingGroupsConfigurer sessionDrivenAdapterProcessingGroups() {
        return spec -> spec
            .processingGroup(SESSION_VIEW).sync();
    }
}
