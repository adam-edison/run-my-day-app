---
name: harness-done
description: Mark the session of a Run My Day work stream done, because its ticket is finished. Use after the pull request of a stream's ticket merges, and when the developer says, in any folder, that a stream, a session, or a ticket is done.
---

# Mark a session done

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-done
   ```

   The repository is the printed path without `/.agents/skills/harness-done` at its end.

2. Run the done script with the full path of the repository. A stream's own session leaves the number out. In any other chat, add the number of the stream, which the `harness-status` skill shows:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-done.script.ts <stream>
   ```

3. When it says that the ticket is still open, ask the developer whether to close the ticket.
   - On a yes, close the ticket with this command, and run step 2 again:

     ```bash
     <repository>/node_modules/.bin/tsx <repository>/tools/github/run-github.script.ts tickets close <number>
     ```

   - On a no, change nothing. Tell the developer that nothing changed, and that `/harness-free` gives the ticket back.
4. When it names work that is not on GitHub, tell the developer what that work is, and ask whether to save it or drop it. Never drop it without their answer. Do what they decide, and run step 2 again.
5. When it says that the stream is marked done, tell the developer. When this chat is that stream's own session, also say that the harness ends this chat within about a minute.

The harness ends the session after its last reply. It then removes the ticket's folder and branches, and gives the stream its next ticket. When the harness is stopped, this happens after its next start.
