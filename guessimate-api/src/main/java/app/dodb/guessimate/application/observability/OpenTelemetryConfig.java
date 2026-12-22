package app.dodb.guessimate.application.observability;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.trace.propagation.W3CTraceContextPropagator;
import io.opentelemetry.context.propagation.ContextPropagators;
import io.opentelemetry.exporter.otlp.http.trace.OtlpHttpSpanExporter;
import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.resources.Resource;
import io.opentelemetry.sdk.trace.SdkTracerProvider;
import io.opentelemetry.sdk.trace.export.BatchSpanProcessor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import static io.opentelemetry.api.common.AttributeKey.stringKey;

/**
 * SMD records every command, query and event as a span as soon as there is an {@link OpenTelemetry}.
 */
@Configuration
@ConditionalOnExpression("${otel.trace.enabled:false} and !'${otel.trace.endpoint:}'.isBlank()")
public class OpenTelemetryConfig {

    @Bean
    public OpenTelemetry openTelemetry(@Value("${otel.trace.endpoint}") String endpoint,
                                       @Value("${spring.application.name}") String serviceName) {
        var exporter = OtlpHttpSpanExporter.builder()
            .setEndpoint(endpoint)
            .build();
        var tracerProvider = SdkTracerProvider.builder()
            .setResource(Resource.getDefault().merge(Resource.create(Attributes.of(stringKey("service.name"), serviceName))))
            .addSpanProcessor(BatchSpanProcessor.builder(exporter).build())
            .build();

        return OpenTelemetrySdk.builder()
            .setTracerProvider(tracerProvider)
            .setPropagators(ContextPropagators.create(W3CTraceContextPropagator.getInstance()))
            .build();
    }
}
