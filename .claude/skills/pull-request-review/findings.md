# Findings

Lessons from earlier reviews, grouped by the change that can bring them back.

## Scope and compatibility

- When porting code, check old callers' fields, switches, stub setters and exports. Drop unused additions.
- After merging `master`, carry edits from deleted paths into moved classes. Check new files for conventions
  `master` added to their peers, even after a clean merge.
- When a build reads a new file or module, check every affected Dockerfile stage. The server's copies modules by name.
- When a skill promises a link, command or file format, check that it produces exactly that.

## Messages and connections

- Check every entry in a JSON list, including nulls, and what happens when a field is missing.
- Check absent keys when replacing comparisons with a switch over a map lookup.
- When a filter can leave nothing, handle that. Falling back to an item it filtered out does what the filter prevents.
- An event can come late or twice. Test an old one after a newer one.
- Test lost connections, server restarts and duplicate replies.
- A queue's only consumer must never wait to put something on that queue.

## Web app

- Check empty, loading and failed states. Show a failed list with a way to try again.
- After a retry, check that already mounted views show the result.
- Enable an animated feature while its screen is open and check that all its parts move together.
- When old data stays up while new data loads, name what's shown, not what was asked for.
- Try links on a page that's already open as well as on a fresh load.
- Cleaning a field when it's left must change nothing the second time, or wrong input turns valid.
- Where a menu or banner overlaps something else, check what receives the click.
- Check that a live update doesn't take the focus from a button or field in use.
- An animation, timer or load can finish after its component is gone or its action was undone. Check that it then does
  nothing.
- What goes with a movement starts with that movement, not when a reply comes in. Test it with a slow server.

## Proof

- When others should see something, the test needs a second person who reads what the first one did.
- Check every case the description names, including why something fails.
