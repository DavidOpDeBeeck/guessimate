---
name: prototype
description: Make options for a Guessimate screen, movement or whole flow that people can play side by side, replay and slow down, in the real app at an invented table. Use for a mock-up or prototype, for options during a brainstorm, or to map a user journey or how several screens fit together.
---

# Prototype

For a single design, show it directly. For a [brainstorm](../brainstorm/SKILL.md), use its option IDs and
recommendation. Every pane is the real app of your branch, with the server invented in the browser. It lives in a
disposable worktree outside every checkout. Never push it.

## Set up

From your own checkout, with what you want to show committed, run [start](start) from this skill's folder with an
unused absolute path, such as `~/guessimate-prototypes/new-round`. It puts the [template](template) over the app there.

## Fill the template

All paths are in the scratch worktree's `guessimate-ui/src/`.

- **Options**: change the app's own code and ask which option it is, while it runs: `if (shown.option === 'B') …`,
  with `shown` from [prototype/shown.ts](template/shown.ts). `Today` is the code without a change. Include it
  when something exists already.
- **Rounds and scenes**: fill [prototype/options.ts](template/options.ts). A round has a title, a recommended ID and
  options with an ID and a note. For a single design use A alone. Append refinements as new rounds, so earlier links
  still work.
- A scene is a table with people and cards, and `play`: what happens, again with every replay. It can `wait`, let
  others do things (`throws`, `comes`, `reveal`, `drop`) and press what you'd press (`tap('New round')`). See
  [types.ts](template/types.ts) and [server.ts](template/server.ts). Pick scenes that matter, such as many people,
  one person or a lost connection, and one without `play` to try it by hand.

Follow the app's own components and styles. With reduced motion the result is the same, only without the
movement. The frame slows down everything that goes by CSS, `element.animate`, timers or `requestAnimationFrame`.

## Share

From `guessimate-ui/`, run `npx ngc -p tsconfig.app.json --noEmit`. Start `npx ng serve --host 0.0.0.0 --port <port>`
in the background on a free port starting at 5210.

Open `http://<address>:<port>/` using the network address (`src` from `ip route get 1.1.1.1`), as people often look on
another device. The address holds what's shown: `#r2/A2+A1/Many people/quarter/phone/dark` compares two options in
round 2, four times as slow. Speeds are `half`, `quarter`, `tenth` and `still` (reduced motion), and sizes `phone` and `desktop`.

Look at it yourself before you share: at `tenth`, light and dark, on a phone's size, in Chromium and in WebKit. WebKit
runs with Playwright in `mcr.microsoft.com/playwright:v1.66.0-noble` and differs most in what turns over or is cut off.
Share the link to the intended view. Keep the server running through feedback. When the choice is made, note it in the
pull request that builds it, stop the server and remove the worktree with `git worktree remove --force`.

## A flow over several screens

Name the person, such as whoever starts a session or opens an invite, and their goal. Walk the flow one step at a time:
where they are, what they see, what they do and what the others see. Add a path for each outcome that changes what they
see, such as a slow server or a lost connection. Note where they wait or need to know something no screen says.

Make one round with option A alone and a scene per step, in order. The frame then lists them as steps. Give each a name,
a `note` on what the person does and its `path`, and `joined: false` before they sit down. The app itself works, so
people can also walk on by hand. Limit other rounds to their own steps with `scenes`.

Lead with the link and the paths in a line each. Then one row per step: screen (existing, changed or new), what moves
on the way in and out, what the server sends, and what's still open. Take open ones to a [brainstorm](../brainstorm/SKILL.md).
