---
name: harness-reconnect
description: Reconnect the Run My Day work streams to the developer's phone. Use when the developer says, in any folder, that a stream, a work stream, or the harness is disconnected or cannot be reached from the phone.
---

# Reconnect the work streams

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-reconnect
   ```

   The repository is the printed path without `/.agents/skills/harness-reconnect` at its end.

2. Run the reconnect script with the full path of the repository:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-reconnect.script.ts
   ```

3. Tell the developer which streams are reconnected, and which busy ones reconnect when they finish. Do this even when nothing looked wrong.
4. When it says that the harness is not running, ask the developer whether to start it. Start it with the `harness-start` skill in the repository.
