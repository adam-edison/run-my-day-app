---
name: harness-stop
description: Stop every work stream of the harness and its programs right away. Use when the developer asks to stop, pause, or shut down the harness or the work streams.
---

# Stop the harness

1. Run this from the root of the original copy of the repository:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-stop.script.ts
   ```

2. Tell the developer that every stream has stopped. When a stream did not stop, give its line, which names the command that stops it.

When this chat is a stream's own session, tell the developer first that the stop also ends this chat.

Each session and its uncommitted changes stay on this computer, and the `harness-start` skill continues them. A test run that was cut off starts over.
