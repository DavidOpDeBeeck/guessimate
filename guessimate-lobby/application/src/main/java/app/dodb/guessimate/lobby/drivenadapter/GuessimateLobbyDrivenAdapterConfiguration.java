package app.dodb.guessimate.lobby.drivenadapter;

import app.dodb.guessimate.lobby.api.event.KeepAliveEvent;
import app.dodb.smd.api.event.bus.ProcessingGroupsConfigurer;
import app.dodb.smd.api.event.delivery.EventSelector;
import app.dodb.smd.durabledelivery.DurableDelivery;
import app.dodb.smd.spring.EnableSMD;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

import static app.dodb.smd.api.event.delivery.EventSelector.eventType;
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

    private static final EventSelector NOT_A_SIGN_OF_LIFE = eventType(KeepAliveEvent.class).negate();

    @Bean
    @ConditionalOnMissingBean(name = "lobbyDrivenAdapterProcessingGroups")
    public ProcessingGroupsConfigurer lobbyDrivenAdapterProcessingGroups(DurableDelivery durableDelivery) {
        return spec -> spec
            .processingGroup(LOBBY_VIEW).sync()
            .processingGroup(LOBBY_METRICS_VIEW).medium(durableDelivery.dispatcher("guessimate." + LOBBY_METRICS_VIEW).selecting(NOT_A_SIGN_OF_LIFE))
            .processingGroup(WEB_SOCKET_SENDER).async().fireAndForget(newSingleThreadExecutor());
    }
}
