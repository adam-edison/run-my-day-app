---
name: harness-start
description: Start or continue the four work streams of the harness with one command. Use when the developer asks to start, resume, or continue the harness or the work streams.
---

# Start the harness

1. Run this from the root of the original copy of the repository. The harness refuses to run from a stream's clone. The first run downloads a clone for each stream, so give it 10 minutes:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-start.script.ts
   ```

2. Tell the developer what each stream does, with its ticket.
3. When a line says "Workspace not trusted", ask the developer to run `claude` once in the folder that the line names, and to accept the trust question. Then run step 1 again. Never accept that question for the developer.
4. When a line gives another error, find its cause before running step 1 again. Running it again is safe, because it continues with the session that a stream already has.

A script then checks each stream every minute, and writes what it did to `.harness/check.log`.
