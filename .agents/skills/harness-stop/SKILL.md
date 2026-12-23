---
name: harness-stop
description: Stop every work stream of the harness and its programs right away. Use when the developer asks to stop, pause, or shut down the harness or the work streams.
---

# Stop the harness

1. Run this from the root of the original copy of the repository:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-stop.script.ts
   ```

2. Tell the developer that every stream has stopped, or give the error.

Each session and its uncommitted changes stay on this computer, and the `harness-start` skill continues them. A test run that was cut off starts over.
