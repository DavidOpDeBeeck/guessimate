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
| `test` | Rules without Spring, such as badges, and the layers | Plain JUnit |
| `useCaseTest` | Command, query and event handlers | `@UseCaseTest`, with stubs for the ports |
| `integrationTest` | Views, repositories and what's sent to browsers | `@IntegrationTest`, against PostgreSQL in Docker |
| `acceptanceTest` | A whole flow over HTTP | `@AcceptanceTest`, against the running server |

- A test for a lobby command extends `CommandHandlerTestBase`: give it the events that came before, send the command with
  `smd.send(...)`, and compare `smd.getEvents()`.
- Run one class with `./gradlew :guessimate-lobby:application:useCaseTest --tests '*SetEstimateCommandHandlerTest'`.
- The web app has no unit tests. Check it in a browser, as the
  [pull request skill](../.claude/skills/pull-request/SKILL.md#verification) says.
