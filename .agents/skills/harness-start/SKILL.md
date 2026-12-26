---
name: harness-start
description: Start or continue the work streams of the Run My Day harness with one command, on the Mac mini, the MacBook Pro, or both. Use when the developer asks, in any folder, to start, resume, or continue the harness or the work streams, or to change how many streams run on each computer.
---

# Start the harness

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-start
   ```

   The repository is the printed path without `/.agents/skills/harness-start` at its end. When the command prints nothing, the harness has never started. Use the original copy of the repository then, because the harness refuses to run from a stream's clone.

2. Run the start script with the full path of the repository. The first run downloads a clone for each stream, so give it 10 minutes:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-start.script.ts
   ```

   When the developer names how many streams run on each computer, add the two numbers, the Mac mini first, such as `4,2`. `0,4` runs everything on the MacBook Pro. Without numbers, the start uses the defaults in `tools/harness/harness.settings.json`.

   The `sessions` part of the same file sets the model and the effort level of every stream. The effort level is `low`, `medium`, `high`, `xhigh`, or `max`. After a change, stop the harness with the `harness-stop` skill, and start it again. Each stopped stream then continues its conversation in a copy of its session with the new values.

   At most two new tickets start in ten minutes, so that their questions do not all come at once. The check every minute starts the next ones.

3. Tell the developer what each stream does, with its ticket and its computer. Also give them the address of the hand test page.
4. When it says that the Mac mini cannot be used, nothing has started. Give the developer the reason, and ask whether to run everything on the MacBook Pro this time. Never choose that for the developer. `docs/mac-mini.md` describes the setup.
5. When a line says "Workspace not trusted", ask the developer to run `claude` once in the folder that the line names, and to accept the trust question. Then run step 2 again. Never accept that question for the developer.
6. When a line gives another error, find its cause before running step 2 again. Running it again is safe, because it continues with the session that a stream already has.

A script then checks each stream every minute, and writes what it did to `.harness/check.log` in the repository. Another script serves the hand test page, and writes its problems to `.harness/page.log`.
