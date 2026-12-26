# AGENTS.md

Guessimate lets a team estimate work together: planning poker at a **card table**, live in everyone's browser.
The server uses Spring Boot and Simple Message Dispatch (SMD). The web app uses Angular.

## Words we use

| Word | Meaning |
|---|---|
| Session | What a team opens and shares by its address, with its last ten rounds. Lives in `guessimate-session`. |
| Lobby | Who is in a session right now, their cards and the settings. Lives in `guessimate-lobby`. |
| Round | From an empty table to the reveal. In the server's code an *estimation*. |
| Player, watcher | Someone with a seat, or someone who just watches. In the code `ESTIMATOR` and `OBSERVER`. |
| Badge | What was special about a round. In the code an *insight*. |
| Table | The whole card table. The look you choose for it is a *tabletop* in the code. |

In text people see, write about what they can do at the table, not about how it's built. Keep it short.

## Process

- Before starting, say what changes and what stays the same. If that's unclear, ask first.
- Work in your own git worktree.
- Give each fact one [home](#docs). Update it in the same pull request as the code, and link to it elsewhere.
- Every change reaches `master` through a [pull request](.claude/skills/pull-request/SKILL.md). Merge only when asked.

## Hard rules

- **Layers.** The domain doesn't depend on Spring, a gateway, the database or the browser. The
  [layers](docs/architecture.md#layers) are checked by a test.
- **Modules.** A module reaches another only through the commands, queries and events in its `api`.
- **Explicit state.** When something can be in different states, each is a case of its own, with only what belongs to
  it: a sealed interface with a record per case in Java, a union of types in TypeScript, or an enum when the cases carry
  nothing. Null, a missing field, an empty string or a flag never stands for a state. Handle every case, so a new one
  doesn't compile until it's dealt with everywhere. `Optional` and null are only for something that isn't there.
- **Saved data.** Sessions, lobbies and events saved by an earlier version still load. Never edit a database changeset that is on
  `master`, add [a new one](docs/architecture.md#database).
- **Lobby state is saved.** Every command loads the lobby from `lobby_view`, so what isn't saved there is lost.
- **Tests.** New behaviour on the server has a test of the [right kind](docs/development.md#tests). Don't write unit
  tests for the web app: check it [in a browser](.claude/skills/pull-request/SKILL.md#verification).

## Code

- Use records for commands, events, queries, values and what's sent to the browser. Give strings with rules their own type.
- Check whether something may happen before recording an event. State changes only by applying the event.
- Inject through the constructor into `final` fields.
- Names: `SetEstimateCommand`, `EstimateSetEvent`, `FindSessionByIdQuery`, `LobbyCommandHandler`, `UserId`.
- Don't write code comments, also not in tests, templates, styles or settings. Let names say it. What someone must know
  to change it safely goes in the [docs](#docs).

## Web app

- Use standalone components with signals. State that outlives a component is in a store, such as `SessionStore`.
- A look that's used in more than one place is a component or a directive, such as `guessTile`. New ones start with `guess`,
  older ones still with `app`.
- Style with Tailwind and the colours in [styles.css](guessimate-ui/src/styles.css). Buttons and actions in text take
  their look from [looks.ts](guessimate-ui/src/app/shared/ui/looks.ts).
- It should feel like a quiet card game: show a change as a movement, and give every action a label.
- Everything works by mouse, touch and keyboard, on a phone and a desktop, in light and dark. With reduced motion the
  result is the same without the movement.

## Docs

| Subject | Home |
|---|---|
| What people can do | [Features](docs/features.md) |
| Modules, layers, messages, database and web app | [Architecture](docs/architecture.md) |
| Building, running and testing | [Development](docs/development.md) |

## Skills

- [brainstorm](.claude/skills/brainstorm/SKILL.md): decide together how something should look, move or work.
- [prototype](.claude/skills/prototype/SKILL.md): options people can play side by side in the real app.
- [smd](.claude/skills/smd/SKILL.md): read it before changing a command, query, event, handler or processing group, with
  [how we use SMD](docs/architecture.md#how-we-use-smd).
- [pull-request](.claude/skills/pull-request/SKILL.md): prepare, verify, update, stack or land pull requests, also for
  `full land` and `full stop`.
- [pull-request-review](.claude/skills/pull-request-review/SKILL.md): review one, fix it or merge it.
