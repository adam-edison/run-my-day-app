---
name: harness-free
description: Take a work stream of the Run My Day harness off its ticket. Use when the developer asks, in any folder, to free a stream, or to take a ticket away from it.
---

# Free a stream

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-free
   ```

   The repository is the printed path without `/.agents/skills/harness-free` at its end.

2. Show which ticket the stream holds, with the `harness-status` skill.
3. Ask the developer to confirm, and wait for the answer. Skip this step when the `plan-ticket` skill sent you here, because the ticket is blocked and what you know is saved on it. Say that the stream loses its conversation and the data of its app copy. Its branch and its uncommitted files stay in its clone. When the ticket is finished, suggest the `harness-done` skill instead.
4. Run the free script with the full path of the repository and the number of the stream:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-free.script.ts <stream>
   ```

5. Tell the developer what the script printed. While the harness runs, the stream then gets its next ticket within a minute. A stream that has no place in the current start gets none.

When this chat is that stream's own session, tell the developer first that freeing the stream ends this chat.
