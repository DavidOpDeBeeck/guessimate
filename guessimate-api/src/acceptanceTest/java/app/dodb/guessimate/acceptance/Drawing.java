package app.dodb.guessimate.acceptance;

import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

class Drawing {

    static void assertIsDrawing(HttpResponse<String> response) {
        assertThat(response.body()).startsWith("<svg");
        assertThat(response.headers().firstValue("Content-Type")).contains("image/svg+xml;charset=UTF-8");
        assertThat(response.headers().firstValue("Cache-Control")).contains("max-age=86400");
    }
}
