package app.dodb.guessimate.acceptance;

import app.dodb.guessimate.lobby.drivingadapter.ws.WebSocketContextManager;
import org.junit.jupiter.api.extension.ExtensionContext;
import org.junit.jupiter.api.extension.ExtensionContext.Namespace;
import org.junit.jupiter.api.extension.ParameterContext;
import org.junit.jupiter.api.extension.ParameterResolver;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.junit.jupiter.SpringExtension;

import java.util.Set;

class GameResolver implements ParameterResolver {

    @Override
    public boolean supportsParameter(ParameterContext parameter, ExtensionContext context) {
        return Set.of(App.class, Game.class, Person.class).contains(parameter.getParameter().getType());
    }

    @Override
    public Object resolveParameter(ParameterContext parameter, ExtensionContext context) {
        var type = parameter.getParameter().getType();
        if (type == App.class) {
            return app(context);
        }
        var game = context.getStore(Namespace.create(GameResolver.class, context.getUniqueId()))
            .computeIfAbsent(Game.class, _ -> new Game(app(context)), Game.class);
        return type == Game.class ? game : game.invite(parameter.getParameter().getName());
    }

    private static App app(ExtensionContext context) {
        var spring = SpringExtension.getApplicationContext(context);
        return new App(
            spring.getEnvironment().getRequiredProperty("local.server.port", Integer.class),
            spring.getBean(WebSocketContextManager.class),
            spring.getBean(JdbcTemplate.class)
        );
    }
}
