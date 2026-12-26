# Development

You need Java 25, Docker and Node 24 with pnpm 10. Without pnpm, use `npx -y pnpm@10.26.2` instead.

## Run

Start a database, then the server on port 8080:

```bash
docker run --rm -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=guessimate postgres:17-alpine
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/guessimate ./gradlew :guessimate-api:bootRun
```

Then the web app on port 4200, which passes `/api` and `/ws` on to the server:

```bash
cd guessimate-ui
pnpm install
pnpm start
```

`API_URL=<address> pnpm start` uses another server.

## Build

```bash
./gradlew build --parallel                 # the server, with every test
cd guessimate-ui && pnpm run build         # the web app
```

The versions of Node and pnpm are in `guessimate-ui/Dockerfile` and in the build workflow. GitHub runs both for every [pull request](../.claude/skills/pull-request/SKILL.md#ci).

## Tests

Each kind has its own folder in a project's `src`, and its own Gradle task.

| Task | What to test there | How |
|---|---|---|
| `test` | Values with rules of their own, files that come with the app, and the layers | Plain JUnit |
| `useCaseTest` | The rules of a table and a session, badges included | `@UseCaseTest`, with stubs for the ports |
| `integrationTest` | What's saved, and what comes back | `@IntegrationTest`, against PostgreSQL in Docker |
| `acceptanceTest` | Whole games, and what the page loads | `@AcceptanceTest`, in `guessimate-api`, against the running server |

- Name a test `operation_condition_expectedOutcome`, such as `setEstimateCommand_cardNotInDeck_isIgnored`. The values
  most tests use, such as `ANNA`, `FIVE` and `ANNA_JOINED`, are in `LobbyApiTestConstants` and `SessionApiTestConstants`.
- Test a rule of a table through its command, with `LobbyFixture`. The events of `given` happened before, and what
  `expectEvents` lists is all that may happen:

  ```java
  fixture.given(ANNA_JOINED, ANNA_PLAYS)
      .when(ANNA, new SetEstimateCommand(NOT_IN_DECK, GLIDE))
      .expectNoEvents();
  ```

  `SessionFixture` does the same for a session. A new table reveals by itself, so the last vote also schedules the reveal.
- An integration test starts only the driven adapters, and its `TestConfig` only the processing group it's about. Publish
  events, and read what they did through the port.
- An acceptance test plays with a `Game` and a `Person` for each parameter. `given` waits until everyone at the table got
  each step, and `expect` compares all the JSON of the very next message. Name every message someone gets before the one
  you're after, as only the `KeepAliveEvent` of every second is skipped. IDs, times, durations,
  the versions of drawings and the table that Random picked show as `<id>`, `<time>`, `<duration>`, `<version>` and
  `<tabletop>`. No other test notices when a name in the JSON changes, so write names as text, not as a class.
- Don't write a test that only checks which methods were called.
- Run one class with `./gradlew :guessimate-lobby:application:useCaseTest --tests '*SetEstimateCommandHandlerTest'`.
- The web app has no unit tests. Check it in a browser, as the
  [pull request skill](../.claude/skills/pull-request/SKILL.md#verification) says.
