# AGENTS.md

This file provides guidance to AI coding assistants when working with code in this repository.

## General Explanation

**Guessimate** is a real-time collaborative estimation application (planning poker) for distributed agile teams. Team members simultaneously select estimates from a shared deck, with real-time synchronization via WebSockets.

**Core Purpose**: Enable distributed teams to estimate work items collaboratively with features like auto-reveal, emoji reactions, configurable timers, and role-based controls (Estimator/Observer).

**Technical Stack**:
- **Backend**: Java 25, Spring Boot 3.4.12, PostgreSQL, WebSocket, SMD Framework (CQRS)
- **Frontend**: Angular 20, TypeScript 5.8, TailwindCSS 4, Signals + RxJS
- **Build**: Gradle multi-module monorepo with Kotlin DSL
- **Observability**: OpenTelemetry, Micrometer, Prometheus

**Key Architectural Patterns**:
- **Hexagonal Architecture** (Ports & Adapters) - strict layer boundaries
- **CQRS** - Command Query Responsibility Segregation via SMD framework
- **Event Sourcing** - aggregates emit events, state built from events
- **Event-Driven** - modules communicate via domain events

---

## Module Overview

```
guessimate/
├── guessimate-api/              # Spring Boot application entry point
├── guessimate-lobby/            # Real-time collaboration
│   ├── api/                     # Public contracts (Commands, Queries, Events)
│   └── application/             # Implementation (domain, handlers, adapters)
├── guessimate-session/          # Persistent session & history
│   ├── api/                     # Public contracts
│   └── application/             # Implementation
└── guessimate-ui/               # Angular frontend
```

### guessimate-api
**Purpose**: Spring Boot application entry point that combines all modules.

**Key Responsibilities**:
- Application bootstrap and configuration
- Observability (OpenTelemetry tracing, Prometheus metrics)
- Command/Query bus interceptors for metrics and tracing
- Database configuration and migrations

**Key Files**:
- `GuessimateApplication.java` - main class importing Session and Lobby configurations
- `CommandBusMetricsInterceptor.java` - command execution metrics
- `QueryBusMetricsInterceptor.java` - query performance metrics

### guessimate-lobby
**Purpose**: Real-time collaborative estimation workspace. Its current state is saved in `lobby_view`; only the connections and running timers are in memory.

**Key Responsibilities**:
- Manage connected users per session (WebSocket connections)
- Track current estimates during voting rounds
- Handle timers, auto-reveal, reactions
- Broadcast real-time updates to all participants

**Domain Model**:
- `Lobby` - aggregate root (emits events, loaded from `lobby_view`)
- `LobbyState` - mutable state container
- `User` - participant with role (ESTIMATOR/OBSERVER)

**Key Commands**: `ConnectUserToLobbyCommand`, `SetEstimateCommand`, `StartEstimationCommand`, `CompleteEstimationCommand`, `SetReactionCommand`, `SetAutoRevealCommand`, `SetTrickThrowsCommand`, `SetCardBackCommand`, `SetTabletopCommand`

**Key Events**: `UserConnectedEvent`, `EstimateSetEvent`, `RevealScheduledEvent`, `EstimationCompletedEvent`, `ReactionSetEvent`

**Key Queries**: `FindLobbyInfoForUserQuery`, `FindActiveLobbiesQuery`, `FindLobbyMetricsQuery`

### guessimate-session
**Purpose**: Persistent session management and estimation history (database-backed).

**Key Responsibilities**:
- Create sessions with human-readable slugs (e.g., "happy-tiger-mountain")
- Store completed estimations with insights
- Manage deck configurations
- Query historical data

**Domain Model**:
- `Session` - aggregate root (max 10 estimations)
- `Estimation` - completed round with votes and insights
- `Deck` - card value template (Fibonacci, T-shirt sizes, etc.)

**Insight Resolvers** (15 types):
- `ConsensusEstimationInsightResolver` - unanimous agreement
- `SoloEstimationInsightResolver` - single voter
- `OutlierPresentEstimationInsightResolver` - deviation detection
- And 12 more for various voting patterns

**Key Commands**: `CreateSessionCommand`, `AddEstimationCommand`

**Key Events**: `SessionCreatedEvent`, `EstimationAddedEvent`

**Key Queries**: `FindSessionByIdQuery`, `FindEstimationsBySessionIdQuery`, `FindDeckByNameQuery`

### guessimate-ui
**Purpose**: Angular 20 frontend with real-time WebSocket integration.

**Key Features**:
- `home` - session creation
- `session` - the page of a session: joining, the connection, and the frame around the table
- `table` - the card table: seats, voting, the reveal and its result
- `settings` - session settings and your profile
- `card-backs`, `tabletops` - the backs and the tables to choose from; the drawings come from the server. What moves on a table is in `tabletops/animations`
- `history` - past estimations
- `debug` - log of what was sent and received, when switched on in the profile
- `metrics` - a few numbers about the whole app

History, settings, profile and the debug log open as screens over the table.

**State Management**: Signals + Services (SessionStore), WebSocket for real-time

**Key Files**:
- `session.store.ts` - the lobby and the connection to the server
- `table.store.ts` - the lobby as the table shows it
- `app.routes.ts` - pages, and the screens over the table

---

## Module Architecture

Each module follows **Hexagonal Architecture** with these layers:

```
module/
├── api/                         # PUBLIC CONTRACTS
│   ├── command/                 # Command definitions
│   ├── event/                   # Event definitions
│   └── query/                   # Query definitions + DTOs
└── application/                 # IMPLEMENTATION
    ├── domain/                  # Aggregate roots, value objects
    ├── usecase/                 # Command/Query handlers
    ├── port/                    # Interfaces for external dependencies
    ├── drivingadapter/          # REST controllers, WebSocket endpoints
    │   └── ws/                  # WebSocket handlers
    └── drivenadapter/           # Repository implementations, external services
        └── *view/               # Read models (CQRS projections)
```

**Layer Dependency Rules** (enforced by ArchUnit):
```
Api → Domain, Driving Adapter, Driven Adapter, Port, UseCase
Domain → Driven Adapter, Port, UseCase
Driving Adapter → Application, Driven Adapter
Driven Adapter → Application
Port → Driven Adapter, UseCase, Domain
UseCase → Application
```

**NEVER** let domain depend on infrastructure frameworks.

---

## Command, Event, and Query Handling

The application uses **SMD (Spring Mini Design)** framework for CQRS (`app.dodb:smd-spring-boot-starter`).

### How It Works

**Commands** - Write operations that change state:
```java
// Sent via CommandGateway
commandGateway.send(new CreateSessionCommand());

// Handlers marked with @CommandHandler
@CommandHandler
public void handle(ConnectUserToLobbyCommand command) { ... }
```

**Queries** - Read operations that return data:
```java
// Sent via QueryGateway
queryGateway.send(new FindSessionByIdQuery(sessionId));

// Handlers return Optional<T>, Set<T>, or direct T
@QueryHandler
public Optional<SessionTO> handle(FindSessionByIdQuery query) { ... }
```

**Events** - Notifications of state changes:
```java
// Published via EventPublisher
eventPublisher.publish(new UserConnectedEvent(...));

// Handlers react to events
@EventHandler
public void on(UserConnectedEvent event) { ... }
```

### Registering a New Command Handler

**Step 1**: Create command in `api/command/`:
```java
public record MyNewCommand(SessionId sessionId, String data) {}
```

**Step 2**: Create handler in `application/usecase/`:
```java
@Component
public class MyNewCommandHandler {

    @CommandHandler
    public void handle(MyNewCommand command) {
        // Implementation
    }
}
```

**Step 3**: Ensure configuration has `@EnableSMD`:
```java
@Configuration
@ComponentScan
@EnableSMD
public class MyModuleConfiguration {}
```

That's it! SMD auto-discovers handlers via component scanning.

### Registering a New Query Handler

**Step 1**: Create query in `api/query/`:
```java
public record FindMyDataQuery(SessionId sessionId) {}
```

**Step 2**: Create handler in `application/usecase/`:
```java
@Component
public class MyQueryHandler {

    @QueryHandler
    public Optional<MyDataTO> handle(FindMyDataQuery query) {
        return repository.findById(query.sessionId());
    }
}
```

### Registering a New Event Handler

**Step 1**: Create event in `api/event/`:
```java
public record MyNewEvent(SessionId sessionId, String data) implements LobbyEvent {}
```

**Step 2**: Add to sealed interface `permits` clause:
```java
public sealed interface LobbyEvent permits
    UserConnectedEvent,
    MyNewEvent,  // ADD HERE
    ... {}
```

**Step 3**: Create handler in `application/drivenadapter/`:
```java
@Component
@ProcessingGroup("my_processing_group")
public class MyEventHandler {

    @EventHandler
    public void on(MyNewEvent event) {
        // React to event
    }
}
```

**Step 4**: Configure processing group in configuration class:
```java
@Configuration
@EnableSMD
public class MyConfiguration {

    @Bean
    public ProcessingGroupsConfigurer myProcessingGroup() {
        return spec -> spec
            .processingGroup("my_processing_group").sync();
    }
}
```

**Processing Group Options**:
- `.sync()` - synchronous, same thread
- `.async().await()` - async, waits for completion
- `.async().fireAndForget()` - async, no waiting

### Command Handler Pattern (with Aggregate)

Standard pattern used in lobby module:

```java
@Component
public class LobbyCommandHandler {
    private final LobbyRepository lobbyRepository;
    private final EventPublisher eventPublisher;

    @CommandHandler
    public void handle(SetEstimateCommand command) {
        doWithLobby(command.sessionId(), lobby ->
            lobby.setEstimate(command.userId(), command.estimate())
        );
    }

    private void doWithLobby(SessionId sessionId, Consumer<Lobby> action) {
        var lobby = lobbyRepository.findBySessionId(sessionId);
        action.accept(lobby);
        lobby.consumeEvents().forEach(eventPublisher::publish);
    }
}
```

---

## Test Strategy

### Test Levels Overview

| Test Type | Location | Purpose | Speed | Dependencies |
|-----------|----------|---------|-------|--------------|
| Unit | `src/test/java` | Isolated logic | Fast | None |
| UseCase | `src/useCaseTest/java` | Handlers with stubs | Fast | SMDTestExtension |
| Integration | `src/integrationTest/java` | Full context + DB | Medium | TestContainers |
| Acceptance | `src/acceptanceTest/java` | E2E scenarios | Slow | Full app + HTTP |
| Architecture | `src/test/java` (api) | Layer boundaries | Fast | ArchUnit |

### What to Test Where

**Unit Tests** (`src/test/java`):
- Insight resolvers
- Utility classes
- Pure domain logic
- Value object validation

Example: `ConsensusEstimationInsightResolverTest.java`

**UseCase Tests** (`src/useCaseTest/java`):
- Command handlers
- Query handlers
- Event handlers
- **Uses stubs for repositories**

Pattern: `given(events) → when(command) → then(assertEvents)`

```java
@UseCaseTest
class ConnectUserToLobbyCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void connectsUserWithUsername() {
        given();  // Empty lobby

        smd.send(new ConnectUserToLobbyCommand(SESSION_ID, USER_ID, Optional.of("Alice")));

        assertThat(smd.getEvents())
            .containsExactly(new UserConnectedEvent(SESSION_ID, USER_ID, "Alice"));
    }
}
```

Base class provides: `given()`, `when()`, `smd.getEvents()`, stubs

**Integration Tests** (`src/integrationTest/java`):
- Repository implementations with real database
- Query handlers with JPA
- Read model projections

```java
@IntegrationTest
class SessionQueryIntegrationTest {
    @Inject QueryBus queryBus;
    @Inject EntityManager entityManager;

    @Test
    void findSessionById() {
        entityManager.persist(new SessionView(SESSION_ID, data));

        var result = queryBus.send(new FindSessionByIdQuery(SESSION_ID));

        assertThat(result).contains(expectedSession);
    }
}
```

**Acceptance Tests** (`src/acceptanceTest/java`):
- Full user workflows
- REST API endpoints
- End-to-end scenarios

```java
@AcceptanceTest
class SessionAcceptanceTest {
    // Full Spring context with random port
    // Tests HTTP endpoints
}
```

**Architecture Tests** (`guessimate-api/src/test/java`):
- Validates hexagonal layer boundaries
- Ensures no illegal dependencies

### Test Annotations

- `@UseCaseTest` - UseCase test with SMD infrastructure
- `@IntegrationTest` - Integration test with DB rollback
- `@AcceptanceTest` - Full app with web environment

### Frontend Testing

- **Do NOT write unit tests for UI components or services**
- Use Jasmine/Karma for any needed frontend tests

---

## Implementing an E2E Feature

Step-by-step guide for implementing a complete feature.

### Example: Adding a "Set Topic" Feature

**Step 1: Define API Contracts** (guessimate-lobby/api)

```java
// Command
public record SetTopicCommand(SessionId sessionId, UserId userId, String topic)
    implements UserActionCommand<SetTopicCommand> {}

// Event
public record TopicSetEvent(SessionId sessionId, String topic)
    implements LobbyEvent {}

// Update sealed interface permits clause!
```

**Step 2: Implement Domain Logic** (guessimate-lobby/application/domain)

```java
// In Lobby.java
public void setTopic(UserId userId, String topic) {
    // Business logic / invariants
    if (!state.isUserAdmin(userId)) {
        return;
    }
    record(new TopicSetEvent(sessionId(), topic));
}

// In LobbyState.java
public void apply(TopicSetEvent event) {
    this.topic = event.topic();
}
```

**Step 3: Create/Update Command Handler** (guessimate-lobby/application/usecase)

```java
// In LobbyCommandHandler.java - add case to switch
case SetTopicCommand(var topic) -> lobby.setTopic(userId, topic);
```

**Step 4: Update Read Model** (guessimate-lobby/application/drivenadapter)

```java
// In LobbyEventHandler.java
@EventHandler
public void on(TopicSetEvent event) {
    var view = lobbyViewRepository.findBySessionId(event.sessionId());
    view.apply(event);
    sendToSession(event.sessionId(), event);
}
```

**Step 5: Add WebSocket Command** (if needed)

Update `WebSocketCommand` sealed interface with new command type.

**Step 6: Write UseCase Tests**

```java
@UseCaseTest
class SetTopicCommandHandlerTest extends CommandHandlerTestBase {

    @Test
    void setsTopic() {
        given(new UserConnectedEvent(SESSION_ID, ADMIN_ID, "Admin"));

        smd.send(new SetTopicCommand(SESSION_ID, ADMIN_ID, "Sprint Planning"));

        assertThat(smd.getEvents())
            .containsExactly(new TopicSetEvent(SESSION_ID, "Sprint Planning"));
    }
}
```

**Step 7: Implement Frontend**

1. Add TypeScript types in `session.ts`
2. Update SessionStore to handle new event
3. Add UI component/controls
4. Wire up WebSocket command sending

### Adding a Tabletop

A table is a folder in `guessimate-lobby/application/src/main/resources/tabletops`, and its id in the list in `ClasspathTabletopRepository`.

| File | What it is |
|---|---|
| `tabletop.json` | its name, `placematText` (`light` or null) and the names of its `animations` |
| `surface-light.svg`, `surface-dark.svg` | the table itself; only a dark one means everyone sees that |
| `placemat-light.svg`, `placemat-dark.svg` | what a card goes on; the path with the id `outline` is its edge |
| `overlay-light.svg`, `overlay-dark.svg` | optional: scenery at the left and right edge, over anything that moves |

Every table but Plain has a surface, a placemat, at least one `ambient` animation (now and then) and one for `consensus` (everyone picked the same card). `cardLanded` (your own card landed on your seat) and the overlay are optional.

An overlay stays within 136 pixels of the left and right edge, and 108 of the top. It only shows on a wide screen, when the cards leave that much free on both sides. Put things at a fixed distance from the top or the bottom, not at a share of the height.

The animations are in `tabletops/animations` in the UI, one file per kind, and get their name in `library.ts` there. Tables can share them.

### Feature Implementation Checklist

- [ ] Define Command in `api/command/`
- [ ] Define Event in `api/event/` + update `permits` clause
- [ ] Implement domain logic in Aggregate
- [ ] Update State object `apply()` method
- [ ] Add handler in UseCase layer
- [ ] Update read model event handler
- [ ] Write UseCase tests
- [ ] Write Integration tests (if DB involved)
- [ ] Update frontend types
- [ ] Implement frontend UI
- [ ] Manual E2E testing

---

## Build and Test Commands

### Backend (Gradle)

```bash
# Build entire project
./gradlew build

# Run application
./gradlew :guessimate-api:bootRun

# Test commands
./gradlew test                    # Unit tests only
./gradlew useCaseTest             # UseCase tests
./gradlew integrationTest         # Integration tests (TestContainers)
./gradlew acceptanceTest          # Acceptance tests
./gradlew check                   # All tests

# Module-specific
./gradlew :guessimate-lobby:application:test
./gradlew :guessimate-session:application:integrationTest
```

### Frontend (Angular)

```bash
cd guessimate-ui
pnpm install
pnpm start          # Dev server with API proxy (API_URL for another backend)
pnpm run build      # Production build
pnpm test           # Run tests
```

### Full Stack Development

- Backend: `http://localhost:8080`
- Frontend: `http://localhost:4200` (proxies `/api/*` and `/ws/*` to backend)

---

## Java Code Conventions

### Records for Immutable Data

```java
// Value objects, Commands, Events, DTOs
public record UserId(String value) {
    public UserId {
        requireNonNull(value, "UserId cannot be null");
    }
}
```

### Sealed Interfaces

```java
public sealed interface LobbyEvent permits
    UserConnectedEvent,
    EstimateSetEvent,
    // ... MUST update when adding new events
    EstimationCompletedEvent {}
```

### Aggregate Pattern

```java
public class Lobby {
    private final LobbyState state;
    private final List<LobbyEvent> events = new ArrayList<>();

    public void doAction(UserId userId) {
        // 1. Check invariants
        // 2. Record event
        record(new ActionEvent(sessionId(), userId));
    }

    private void record(LobbyEvent event) {
        state.apply(event);  // Update state
        events.add(event);   // Accumulate for publishing
    }

    public List<LobbyEvent> consumeEvents() {
        var copy = new ArrayList<>(events);
        events.clear();
        return copy;
    }
}
```

### Dependency Injection

Always constructor-based, all fields `final`:

```java
@Component
public class MyHandler {
    private final SomeDependency dependency;

    public MyHandler(SomeDependency dependency) {
        this.dependency = dependency;
    }
}
```

### Naming Conventions

- Commands: `<Action>Command` (e.g., `SetEstimateCommand`)
- Events: `<Action>Event` (e.g., `EstimateSetEvent`)
- Queries: `Find<Resource><Criteria>Query` (e.g., `FindSessionByIdQuery`)
- Handlers: `<Domain><Type>Handler` (e.g., `LobbyCommandHandler`)
- IDs: `<Entity>Id` (e.g., `UserId`, `SessionId`)

---

## Important Reminders

1. **Update sealed interface permits** when adding new Commands/Events
2. **Configure processing groups** for new event handlers
3. **Write UseCase tests** for all new handlers
4. **Update `lobby_view`** when adding state to Lobby - every command loads the lobby from it, so what isn't saved there is lost
5. **Use records** for all immutable data structures
6. **Follow hexagonal boundaries** - domain must not depend on frameworks
7. **Constructor injection only** - no field or setter injection

---

## AI Assistant Workflow

### Brainstorming and Prototypes

- **`/brainstorm`**: decide together how something should look, move or work, before building it.
- **`/prototype`**: options people can play side by side, in the real app at an invented table. Also for a flow over several screens.
