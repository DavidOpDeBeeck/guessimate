# Architecture

## Modules

| Module | What it does |
|---|---|
| `guessimate-session` | Sessions, their rounds with badges, and the decks. |
| `guessimate-lobby` | The live side: who's there, cards, timer, reactions, settings, card backs and tables. |
| `guessimate-api` | Starts both as one Spring Boot application, with the database setup, metrics and tracing. |
| `guessimate-ui` | The Angular web app. |

The lobby listens to `SessionCreatedEvent` to make a lobby for each session. At a reveal it sends `AddEstimationCommand`
to the session, which picks the badges and keeps the round. Its `Turnout` says whether everyone voted, and if so how quickly.

## Layers

`guessimate-session` and `guessimate-lobby` each have an `api` project with their public commands, queries, events and
the records those carry, and an `application` project:

| Package | Holds | Used by |
|---|---|---|
| `domain` | `Lobby`, `Session`, their state and values, and the rules. No gateways, storage or clock: the handler passes in what they need to know. | `usecase`, `port`, `drivenadapter` |
| `usecase` | Command and query handlers | |
| `port` | What the use cases need from outside | `usecase`, `drivenadapter` |
| `drivenadapter` | The database, the views, allowed card back and table IDs, and sending to browsers | |
| `drivingadapter` | HTTP controllers, the WebSocket, timers and jobs | `drivenadapter` |

`ArchitectureTest` checks this. Each layer has one configuration class. With `@EnableSMD` it finds its
handlers, and it names their processing groups.

## Commands and events

A handler loads the `Lobby` or `Session`, calls it, and publishes the events it recorded. The aggregate checks its rules,
records an event, and changes its state only by applying that event. Event handlers then update the views, in the same
transaction unless it says otherwise:

| Processing group | What it does |
|---|---|
| `lobby_creation` | Makes the lobby of a new session. |
| `lobby_view`, `session_view` | Save the current state. Commands load from it and queries read it. |
| `lobby_metrics_view` | Counts for the metrics page, through SMD's durable delivery: in a transaction of its own, at most a few seconds later, and again until it works. |
| `estimation_timer_process_manager` | Completes a round when its timer or countdown ends. |
| `web_socket_sender` | Sends to the browsers, in order, on a thread of its own. |

### How we use SMD

The [SMD skill](../.claude/skills/smd/SKILL.md) says how to work with it. It describes 0.0.14, the version in
`gradle/libs.versions.toml`, and was copied from commit `ca7bcb1` of
[SMD](https://github.com/DavidOpDeBeeck/simple-message-dispatch), without its evals. Update both together. Where we differ from it:

| In the skill | Here |
|---|---|
| `drivingport`, `drivenport` | `api`, `port` |
| `Get<Thing>Query` | `Find<Thing>Query` |
| Flyway | [Liquibase](#database) |
| `@Aggregate`, loaded from its events | `Lobby` and `Session` load from their view. Existing ones have no stored events, and a lobby has too many. |
| Sending to others goes through durable delivery | `web_socket_sender` sends right away, in order, without waiting for the commit. Whoever misses something gets the whole lobby on reconnecting. |

The event store is off, because nothing reads from it. `smd.event-store.enabled` turns it on. It then stores every event
but `KeepAliveEvent` and `LobbyInfoSetEvent`.

An event that waits for the metrics is in the database too, until it's handled, and the next release may be the one that
reads it. So every event has a name in `EventStoreConfiguration` and keeps its fields: one with other fields gets a
[new version](../.claude/skills/smd/references/stored-events.md) there. The metrics wait behind an event that can't be read.
Their handler flushes each change. A failure then holds up only the lobbies in the same lane, and not all of them.

### The state of a lobby

The same types are in the events, the domain, the database and the web app, so each says the same everywhere:

| Type | Cases |
|---|---|
| `Round` | `Voting`, with its `RoundTimer` and `Countdown`, or `Revealed`, with the estimation it became, its deck, and its players with their votes |
| `RoundTimer`, `Countdown` | `Off` or `NotStarted`, or `Running` until a moment |
| `Seat` | `Undecided`, `Watching`, or `Playing` with a `Vote` |
| `Vote`, `Reaction` | `NotVoted` or `None`, or `Voted` and `Given` with what was chosen |

At a reveal the votes move from the seats to the round. So the cards stay on the table until the next round, whoever leaves,
starts watching or picks another deck, and someone who joins sees the same as everyone else.

Nothing in these can be missing: what may not be there has a case for that, and a record refuses null.

In JSON `type` says which case it is, such as `{"type": "PLAYING", "vote": {"type": "NOT_VOTED"}}`.

### One lobby at a time

Commands for one lobby run one at a time on that lobby's own thread, so two people can't overwrite each other. They wait
for that thread before their transaction starts. Otherwise those waiting hold every database connection, and the lobby's
own thread can't get one to continue.

## The WebSocket

A browser connects to `/ws/lobby/{sessionId}` once someone has chosen a seat or to watch. It first gets the whole lobby
as `LobbyInfoSetEvent`, then every `WebSocketEvent` of that lobby. It sends a `WebSocketCommand`. Both carry their record's
name in `type`.

Every event goes out as a `SentEvent`, which says who did it, such as
`{"by": {"type": "PERSON", "userId": "…"}, "event": {"type": "DeckSetEvent", …}}`. `by` is the `Actor`, the principal of
SMD: a person, or the server when a timer ends. A command doesn't say who sent it. The WebSocket handler does, with the
ID the server made up for the connection, so nobody can act as someone else. SMD stores the principal under its class name,
so don't move or rename `Actor` and its cases.

Sending doesn't wait for the commit, so an event can reach a browser just before it's saved. When a browser loads something
because of an event, it tries again until it's there, as `fetchHistoryWith` in `session.store.ts` does for a new round. If
saving still fails after an event was sent, browsers show it until they reconnect. That's rare, as the lobby checks a
command before it records anything.

Every 15 seconds the server removes who is no longer connected, and tells the rest that it's still there.
`guessimate.sign-of-life` changes how often. A lobby that can't be checked is logged, and doesn't stop the others.

## Adding something to the lobby

1. Add the command and the event in `guessimate-lobby/api`, to the `permits` of `WebSocketCommand`, `LobbyEvent` and
   `WebSocketEvent`, and to the lists in `WebSocketJsonConfiguration`.
   Both API projects know nothing about JSON: the names of the cases of a sealed type, such as `RoundTimer`, are in
   `LobbyJacksonModule` and `SessionJacksonModule`, for everything that writes JSON.
2. Name the event in `EventStoreConfiguration`.
3. Add the rule to `Lobby`, and the case to `LobbyCommandHandler`, `LobbyState` and `LobbyData`, which is what's saved.
   For a new field, give older rows theirs in a [new changeset](#database).
4. Add it to `session.model.ts`, `lobby-events.ts` and `session.store.ts` in the web app, and to `server.ts` in the
   prototype skill.

## Caching web assets

Angular gives JavaScript, CSS, fonts, imported drawings and recordings a content hash in the filename.
Changing a file gives it a new URL. [Nginx](../guessimate-ui/nginx.conf) lets browsers reuse those files for a year
without checking for changes. The favicon and app icons keep their names and stay fresh for a day. Browsers
revalidate the HTML and app manifest before reusing them so they can pick up a new release.

## Adding a design

The web app owns the artwork, names and animations. The lobby saves and shares IDs. The two builds are independent,
so **register the same ID in both**. Keep existing IDs stable for saved games and browser preferences.
For card backs and tables, keep the first entry in both lists the same. It is the default when a player joins or a
session starts. For stickers, follow [Adding a sticker](#adding-a-sticker).

| Design | Web app, under `guessimate-ui/src/app/features` | Lobby, under `drivenadapter` |
|---|---|---|
| Card back | [card-backs/card-backs.ts](../guessimate-ui/src/app/features/card-backs/card-backs.ts) | [FixedCardBackRepository](../guessimate-lobby/application/src/main/java/app/dodb/guessimate/lobby/drivenadapter/cardback/FixedCardBackRepository.java) |
| Table | [tabletops/tabletops.ts](../guessimate-ui/src/app/features/tabletops/tabletops.ts) | [FixedTabletopRepository](../guessimate-lobby/application/src/main/java/app/dodb/guessimate/lobby/drivenadapter/tabletop/FixedTabletopRepository.java) |

1. Add a folder named after the ID next to the web app list. For a card back, add a `card-back.ts` that satisfies
   `CardBackDefinition` and import `drawing.svg` as `drawing`. For a table, follow [Adding a table](#adding-a-table).
2. Import the definition into the web app list where it should appear in the picker. Add the ID to the lobby list.
   The lobby ignores unknown changes and gives someone joining with an unknown card back the default.
3. Check both pickers and play a round in two browsers. Check the other player sees your choice.

Import each SVG beside its definition. The build checks that the file exists and gives the import the type
[`SvgUrl`](../guessimate-ui/src/app/shared/svg-url.ts). Angular writes the drawing to [a versioned URL](#caching-web-assets) under `/media/`.

## Adding a table

Follow [Adding a design](#adding-a-design). See [Pond](../guessimate-ui/src/app/features/tabletops/pond/tabletop.ts)
for a table with all the parts.

In `tabletop.ts`, give the table an ID, a name, its themes and its animations. Use
[`TabletopDefinition`](../guessimate-ui/src/app/features/tabletops/tabletop-definition.ts) to check the definition.

- Supply `themes.dark`. Add `themes.light` if the table has a light version. With only a dark version, as on
  [Felt](../guessimate-ui/src/app/features/tabletops/felt/tabletop.ts), everyone sees that version.
- Each theme needs a `surface`. Omit `placemat` or `overlay` when there is no drawing for it.
- A placemat has a `drawing` and a `textColor` of `LIGHT` or `DARK`. Give its outline path the ID `outline`
  for the moving line around a seat. If the drawing fails to load, the table keeps its colours and tries
  again when the next round starts.
- An overlay stays within 136 pixels of the left and right edge, and 108 of the top. It only shows when the cards leave
  that much free. Place things at a fixed distance from the top or the bottom, not at a share of the height.
- Set a loader for `ambient` (now and then), `cardLanded` (your own card landed) and `consensus` (everyone chose
  the same card). Use `noAnimation` for any that should do nothing. Use `shuffle` to vary an effect without
  repeating it twice in a row.
- Put the loaders in [animations.ts](../guessimate-ui/src/app/features/tabletops/pond/animations.ts) beside the
  definition. Use `import()` so only the current table loads its animations. Shared effects go in
  `tabletops/animations`. Check the drawings in both themes and with reduced motion.
- Text and lines on a table use the `on-table` colours from `styles.css`: `soft`, `name`, `coral`, `line` and `off`. Their
  values follow the table: darker on a light drawing, light on a table that's always dark, the usual ones on any other. A
  table without a placemat counts as plain. New ones are only for something none of these five can do.
- The settings show the middle of the surface, with the table's name at the bottom left: white on a dark table, dark on any
  other. Check that you can read it there.

## Adding a sticker

Use [Heart](../guessimate-ui/src/app/features/stickers/heart/sticker.ts) as an example. Each sticker has a folder
under `guessimate-ui/src/app/features/stickers`.

- In `sticker.ts`, give the sticker its ID, accessible name, imported drawing and animations. Register it in
  [stickers.ts](../guessimate-ui/src/app/features/stickers/stickers.ts) in sheet order.
- Use the existing ID for a change of artwork. For a new reaction, add the same ID to the
  [web app's Emoji type](../guessimate-ui/src/app/features/session/models/session.model.ts) and the
  [lobby's Emoji enum](../guessimate-lobby/api/src/main/java/app/dodb/guessimate/lobby/api/event/Emoji.java).
- In `drawing.svg`, use a 48 by 48 view box and mark the white outline paths with `data-outline`. Those paths
  also draw the gap left on the sheet. The first reveal with reactions enabled loads the drawings. The sheet,
  moving stickers and cards reuse inline copies so the parts can move independently. Only loaded stickers appear on the
  sheet and on cards. If none load, the sheet stays hidden. The next reveal retries any failed drawings.
- In `animations.ts`, define `idle` for hovering and replaying the drawing, and `landed` for the effect on the card.
  Check tapping, dragging, replaying and taking the sticker back with two players and with reduced motion.

## Database

PostgreSQL, with Liquibase. Each module has numbered changelogs in its own `src/main/resources/db/changelog`, listed in
its `master-*-api.xml`. `guessimate-api` runs them all, and SMD's own tables: a copy of the SQL of the SMD version we use,
in `db/changelog/smd`.

`created_at` in `lobby_metrics_view` is in UTC without saying so. Compare it in seconds, or the database takes it for the
server's own time.

## Web app

Each folder in `guessimate-ui/src/app/features` is one part of the app.

| Part | Role |
|---|---|
| `session/services/session.store.ts` | The connection, joining, and the lobby as the server last sent it |
| `session/services/lobby-events.ts` | The lobby after each event |
| `table/table.store.ts` | The lobby as the table shows it: your card is there before the server says so, and the reveal waits for cards in the air |
| `sounds/services/table-sounds.ts` | Which [sound](#sounds) goes with what happens at the table |
| `app.routes.ts` | The pages. Settings, Profile, History and the debug log are screens over the table. |

`index.html` picks light or dark before the app has loaded, by the same rule as `ThemeService`. Change them together.

What scrolls on a screen stays as wide as the buttons below it: in a `guess-scroller`, the scroll bar takes its
room from the space beside it. On a narrow window that's enough for the 12 pixels in `styles.css`. A wider bar
covers part of the check marks.

Safari needs some care with what flies over the table:

- Animate the transform or the shadow, not both at once, or it drops frames.
- Draw a card at the size it has on the table and show it smaller elsewhere. Enlarged, it's blurry.
- Give a card that crosses the edge a layer of its own, or a strip of it stays behind.
- It ignores the opacity of something without a size.

On a touch screen, `:hover` stays on what was tapped last. The cards in your hand look at the kind of pointer instead: a
mouse or a pencil raises a card, a finger doesn't.

### Sounds

The table only tells `TableSounds` what happened. `SoundsService` knows whether you want to hear it, and `audio/voices.ts`
what it sounds like.

- A browser keeps a page silent until someone taps, and complains about one that tries. So `SoundsService` first makes its
  `AudioContext` in a tap, and only then loads the voices and the recordings. With sounds off it does neither.
- A landing never depends on what someone voted. Nobody may hear a vote.
- Each sound goes with a movement and stops when that's cut short. A new round, a lost connection, another browser tab and
  leaving the table cancel what was still to come.
- Everyone agreeing is read from the cards on the table, so its notes don't wait for the badges from the server.
- The fan of a new round in `audio/voices.ts` follows the delays of `.place` in `hand.component.ts`. Change them together.
- The limiter in `audio/instruments.ts` makes the first 100 milliseconds it hears too soft. So it's warmed up with something
  inaudible, stays when the rest is silenced, and the example you hear when you turn sounds on waits for it.

Import each WAV from `audio/recordings/` in [recordings.ts](../guessimate-ui/src/app/features/sounds/audio/recordings.ts)
and add it to its group. The import gives you a [SoundUrl](../guessimate-ui/src/app/shared/sound-url.ts) with the
same [caching rules](#caching-web-assets) as a drawing.

The recordings are trimmed from [Casino Audio](https://kenney.nl/assets/casino-audio) and
[50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) by Kenney, both in the public domain (CC0).

## Metrics and traces

The server has its health and Prometheus metrics on port 8081, under `/actuator`. With `OTEL_TRACE_ENABLED=true` it sends
every command, query and event as a trace to `OTEL_TRACE_ENDPOINT`.
