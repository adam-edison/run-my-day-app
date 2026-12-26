---
name: harness-status
description: Show what each work stream of the Run My Day harness does. Use when the developer asks, in any folder, for the status of the harness or the streams, which ticket a stream holds, or whether a stream waits for them.
---

# Show the status of the harness

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-status
   ```

   The repository is the printed path without `/.agents/skills/harness-status` at its end.

2. Run the status script with the full path of the repository:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-status.script.ts
   ```

3. Tell the developer, for each stream, its ticket or that it is free, its computer, whether it works or waits for them, and whether the phone is connected. Name each stream whose ticket is finished but whose session is not done yet. Also give them the address of the hand test page, when the script prints it.
