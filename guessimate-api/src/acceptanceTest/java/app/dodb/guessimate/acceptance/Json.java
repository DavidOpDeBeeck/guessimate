package app.dodb.guessimate.acceptance;

import org.json.JSONException;
import org.skyscreamer.jsonassert.JSONAssert;
import org.skyscreamer.jsonassert.JSONCompareMode;

class Json {

    static void assertSame(String expected, String actual, JSONCompareMode mode) {
        try {
            JSONAssert.assertEquals(expected, hideWhatChangesIn(actual), mode);
        } catch (JSONException e) {
            throw new IllegalArgumentException(e);
        }
    }

    private static String hideWhatChangesIn(String json) {
        return json
            .replaceAll("\"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\"", "\"<id>\"")
            .replaceAll("\"\\d{4}-\\d{2}-\\d{2}T[\\d:.]+Z\"", "\"<time>\"")
            .replaceAll("\"PT[\\dHMS.]+\"", "\"<duration>\"")
            .replaceAll("(\"type\":\"(RANDOM\"|RandomTabletopSetEvent\",\"sessionId\":\"[^\"]+\"),\"(id|tabletop)\":)\"\\w+\"", "$1\"<tabletop>\"")
            .replaceAll("\\?v=[0-9a-f]{8}\"", "?v=<version>\"");
    }
}
