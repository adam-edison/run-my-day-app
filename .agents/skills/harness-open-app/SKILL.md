---
name: harness-open-app
description: Open the hand test copy of the app of a Run My Day work stream, with the stream's newest changes. Use when the developer asks, in any folder, to open, start, or see the app of a stream or a ticket.
---

# Open the app of a stream

This skill works from any folder. The personal skills folder holds a link to it, and the link shows where the repository is.

1. Find the repository:

   ```bash
   readlink ~/.claude/skills/harness-open-app
   ```

   The repository is the printed path without `/.agents/skills/harness-open-app` at its end.

2. Find the number of the stream with the `harness-status` skill when the developer names a ticket. A stream's own session can leave the number out.
3. Run the script with the full path of the repository. It builds the app first, and it can wait for its turn while two test runs or web builds use that computer. So run it in the background:

   ```bash
   <repository>/node_modules/.bin/tsx <repository>/tools/harness/run-harness-open-app.script.ts <stream>
   ```

4. Give the developer the Tailscale address that it prints, which opens on every device of theirs. The account is `hand-test@example.com` with the password `a-long-test-password`.

The first time for a ticket, the app has an empty database with that account. After that, the app keeps its data, and each run brings in the newest changes. The printed address clears what the browser stored for an earlier version, so always give that address in full. The app closes when the harness stops, and its data goes away when the stream leaves the ticket.
