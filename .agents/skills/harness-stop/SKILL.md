---
name: harness-stop
description: Stop every work stream of the Run My Day harness, its tests, and its app copies right away. Use when the developer asks, in any folder, to stop, pause, or shut down the harness or the work streams.
---

# Stop the harness

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-stop
   ```

   The repository is the printed path without `/.agents/skills/harness-stop` at its end.

2. Run the stop script with the full path of the repository:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-stop.script.ts
   ```

3. Tell the developer that every stream has stopped. When something did not stop, give its line. For a stream, the line names the command that stops it.

When this chat is a stream's own session, tell the developer first that the stop also ends this chat.

Each session and its uncommitted changes stay on this computer, and the `harness-start` skill continues them. The hand test page stops as well, and keeps every result, note, and screenshot. The data of each app copy stays too. A test run that was cut off starts over.
