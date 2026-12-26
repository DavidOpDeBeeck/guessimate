# Features

What people can do in Guessimate. Keep it to one line per promise, and update it in the pull request that changes one.

## Sessions

- Anyone starts a session with one click, without an account.
- A session has an address with three words. Whoever opens it can join.
- A session keeps its last ten rounds.

## Joining

- You pick a name of at most 16 characters. Without one you're named after an animal.
- You pick the back of your cards. The browser remembers it and your name.
- You take a seat, or just watch. Until then nobody sees you.
- At the table you can switch between playing and watching at any time.

## A round

- You throw a card, throw another one instead, or take it back, until the reveal.
- Your hand always looks the same: a card you pick up or throw leaves its place open until it's back.
- At the table others see that you have a card, not which one. The debug log does show it.
- How you drag and let go decides how the card flies, and everyone sees it fly the same way.
- Anyone can reveal once there's a card on the table, and anyone can start a new round.
- With auto reveal, the cards turn over a second after the last player's card. Taking a card back or someone sitting
  down stops the countdown. Another card starts it again.
- With a timer of 5, 10 or 30 seconds, the cards turn over when it runs out. Without any card, the round stays open
  and the timer stops.

## After the reveal

- The cards turn over above their seat and glide into piles, the most votes first. The title and History show the result
  once every card is open.
- "New round" comes once its cards have dropped, so a tap meant to reveal never skips the result.
- Who didn't vote stays visible: their empty places slide together into a last pile, "No vote", with the names below.
- A round gets at most two badges: one about the votes, such as Consensus or Outlier, and one about the session, such as
  On fire. Tapping a badge says what it means.
- You react with a sticker on your own card. Everyone sees it.
- History shows the last rounds with their votes and badges, also for someone who joined later.

## Settings for the whole table

Anyone can change these, and everyone sees the change at once.

- The deck: Modified Fibonacci, Fibonacci, Powers of 2, T-shirt, Sequential or Risk Level. Another deck clears the cards.
- The table: Plain, Linen, Oak, Pond or Felt.
- The timer, auto reveal, reactions and trick throws.
- Auto join: whoever comes in plays or watches by themselves.

## Your own settings

- Your name, the back of your cards, and a light, dark or system look.
- Soft sounds for what the cards do, off until you turn them on. The browser remembers it.
- A debug log of what your browser sent and received.

## Connection

- When the connection drops, the page says so and tries again by itself.
- Someone who is gone leaves the table within about fifteen seconds.
- The lobby survives a restart of the server.

## Numbers

- The metrics page shows who is playing now, all rounds ever played, and the new tables of each of the last eight weeks.
