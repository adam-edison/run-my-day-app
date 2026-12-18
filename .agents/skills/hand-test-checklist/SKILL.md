---
name: hand-test-checklist
description: Check a hand test's format and every quoted text against the built branch, start the branch's test copy, and put its checklist on the developer's checklist page. Use in step 14 of the next-ticket skill, and before any hand test or retest goes to the developer.
---

# Hand test checklist

The developer runs each hand test from a checklist page at http://localhost:3099, with the app in a second window. Every quoted text must be text the developer can see on screen at the window size in the preconditions. A checklist goes on the page only after every check below passes.

## 1. Check the format

- Write `/tmp/test-steps-<number>.md` by following the hand-test-steps skill.
- Run `node_modules/.bin/tsx .agents/skills/hand-test-checklist/check-format.mts /tmp/test-steps-<number>.md` from the repository root.
- Fix each problem it lists until it prints `FORMAT OK`. It refuses a step with more than one action, a case without Steps or Expected, and preconditions without an address, a window size, and the sign-in.

## 2. Walk every step in a browser

- In the branch's worktree, copy `walk-template.txt` from this folder to `e2e/zz-walk-<number>.e2e.test.ts`, and set its ticket number and window size from the preconditions.
- Write one block per test case. Do each step exactly as written, and find each control by the text a person sees: `page.getByText`, `page.getByPlaceholder`, or the field next to a visible label. Never find a control the steps name by `getByRole` with a name, `getByLabel`, or an `aria-label`, because those read names that are not on screen.
- Press a control the steps quote with `await press(page, '<its visible text>')`, which counts the text as seen. Wait for each new screen to finish opening before the next step, because a closing screen can still hold the same text.
- End each block with `await recordCase(page, '<case number>')`. It saves a screenshot and the visible text of that moment.
- Only text shown by the browser's own tools, such as a DevTools panel, goes in `browserToolTexts`. Every other quote must be checked.
- Run it with `npm run test:e2e -- e2e/zz-walk-<number>.e2e.test.ts`. The test fails when any quoted text of the steps file was never visible, and lists the missing quotes.
- Open every screenshot in `/tmp/walk-<number>/` and compare it with its case's Expected list, line by line. Text that is cut off, wrapped, or hidden counts as a failure.
- Fix the steps or the code until the walk passes and every screenshot matches. Then delete the walk file. It is never committed.

## 3. Start the test copy

- Run `mkdir -p /tmp/test-copy` once per machine, before the first copy or the checklist server starts.
- Copy the steps file to `~/run-my-day-hand-tests/`, then run `gh pr ready <number>` for each pull request of the branch.
- Every minute, the checklist server starts a copy for each ready pull request whose ticket has a steps file in `~/run-my-day-hand-tests/` and no copy yet. It needs a worktree that has the branch.
- It runs `npm install` and `npm run build:web` in the worktree, and starts `start-copy.mts` on the next free port of 3200, 3300, 3400, and so on. The copy's output goes to `/tmp/copy-<number>.log`.
- The copy has a fresh database and the account hand-test@example.com with the password a-long-test-password.
- After `COPY READY`, the server adds the copy to `/tmp/test-copy/copies.json` and logs `AUTO COPY <number> http://localhost:<port>`. On `AUTO COPY FAILED <number>`, read the reason or the copy's log, fix it, and push. The server tries again on the next commit.
- When the copy needs a secret, such as the Google settings, the developer starts it, because Claude cannot run Doppler. Add `"<number>": "http://localhost:<port>"` to `/tmp/test-copy/copies.json` before `gh pr ready`, so the server does not start a second copy. The first test cases then give each setup task the developer does, with every command to run in a code block, ending with the `doppler run --` command that starts the copy.
- Every minute, the checklist server merges main into each copy's branch. When a copy's branch has a new commit, from that merge or from its builder, it rebuilds the web app, restarts the copy with its data kept, and pushes its own merge. Act on `COPY CONFLICTS`, `COPY MERGE NEEDS A FIX`, `COPY SKIPPED`, `COPY UPDATE FAILED`, `COPY RESET`, `COPY RELAUNCH FAILED`, and `COPY RELAUNCHED` lines at once: send a conflict or a failed check to the branch's builder, and tell the developer when a copy lost its data. On `COPY RELAUNCH FAILED`, read the copy log and restart the copy by hand. `COPY RELAUNCHED` means the copy restarted with a fresh database.
- The page shows the copy's address in place of every `http://localhost:<port>` address in the steps, so the steps may name any localhost port. The steps file itself keeps its text, so passed cases stay passed.
- When a phone test needs a secure page, give the copy its own Tailscale address, so one address always points to one copy. Run `tailscale serve --bg --https=<copy port + 1043> http://localhost:<copy port>`, such as 4943 for a copy on 3900. Start the copy with `TAILSCALE_HOST` set to the Mac's Tailscale name and `TAILSCALE_HTTPS_PORT` set to that port. The steps name the address with its port, such as `https://<Tailscale name>:4943`. Never serve a copy on the default port 443. Run `tailscale serve --https=<port> off` when the copy stops.

## 4. Put the checklist on the page

- The page lists a ticket once `/tmp/test-copy/copies.json` has its copy and `~/run-my-day-hand-tests/test-steps-<number>.md` exists. The page reads its steps from that file.
- The developer starts the checklist server once, from a terminal with Doppler access, because it restarts the port 3100 server, which runs through Doppler. The command is `cd <main checkout> && npm run checklist`. It moves the main checkout to the newest main, reinstalls packages when package-lock.json changed, and starts the server with its output in `/tmp/test-copy/checklist-server.log`.
- When the checklist server does not answer at http://localhost:3099, ask the developer to start it with that command.
- Watch for results with the Monitor tool, using the command `tail -n 0 -F /tmp/test-copy/checklist-server.log | grep --line-buffered -E "RESULTS|CHECKS FAILED|CONFLICTS|COPY|AUTO|Error|EADDRINUSE"` and a timeout of 30 minutes. Start it again each time it ends, while any checklist is on the page. Never use `grep -m 1` here, because `tail` keeps the command running after the first match, so it never reports.

## 5. Act on each result

Each `RESULTS <number>` line means the developer submitted `~/run-my-day-hand-tests/results/<number>-<time>.md`. Read the newest file for that number at once.

- Send each failed case and its notes to the ticket's builder.
- File each ticket a note asks for, with the milestone the note names, and add it to the build order.
- Answer each question a note asks.
- A result's `Screenshot:` lines give the path of each screenshot the developer pasted into that case's notes. Read each one before acting on the case.
- The server keeps each passed case in `~/run-my-day-hand-tests/results/passes/<ticket>.json`, keyed by the case's text. A retest shows only new, changed, and failed cases as waiting, so after a fix, add new cases for what changed and leave passed cases' text alone.
- Each `CONFLICTS <pull request>` line means an open pull request that is not a draft conflicts with main. The server checks every minute and reports each conflicting commit once, and the merge list marks it "Merge conflicts with main". Send it to the ticket's builder to merge main, resolve, renumber any clashing migration, run the full check, and push at once.
- Each `CHECKS FAILED <pull request>` line means a pull request in the merge queue has a failing GitHub check. The server checks the queue every minute and reports each failing commit once, and the page marks it "Checks failing" instead of offering it for merge. Read the failure with `gh pr checks <pull request>` and `gh run view <run id> --log-failed`, and send it to the ticket's builder to fix at once.
- When every case has passed and the newest result has no notes, the server adds each ready pull request of the ticket to `/tmp/test-copy/merge-queue.json`, in number order. It logs `AUTO MERGE-QUEUE <pull request>` for each one.
- When every case has passed but the newest result has notes, the page lists the ticket under "Notes to handle". Act on each note. When no note asks for a change, add the ticket's pull requests to the merge queue yourself, in merge order, as `{"number": <pull request>, "reason": "<one plain sentence>"}`.
- Add a pull request with nothing to test on screen to the merge queue the same way, with a reason that says so. The checklist page lists the open ones under "Ready to merge" with links.
- Each `AUTO FAILED: <reason>` line means a routine step stopped partway that minute. Read the reason, fix what it names, and tell the developer when you cannot.
- Every reply to the developer's question or request also goes on the page under "Replies". Write it with the Write tool as `~/run-my-day-hand-tests/replies/<short-name>.md`, with `# <title>` as the first line, then the full reply. The developer's "Mark read" button moves it to `replies/read/`.
- The page lists each open pull request with no hand test on the page and no merge entry under "Not set up yet". Set up its hand test, add it to the merge queue, or leave it while its builder works on it.

## Ask the developer a decision

Every question for the developer, including a build plan to confirm, goes on the checklist page, never only in chat.

- Write `~/run-my-day-hand-tests/decisions/<ticket>-<short-name>.md`. Its first line is `# <the question>`. Then give the background, the current code with file and lines, and the proposed change, in short paragraphs. Write each option as a list item that starts `- **A. <option>**`, with its cost, and mark the recommended one.
- Write each link to a local page with the Mac's network address from `ipconfig getifaddr en0`, never `localhost`, so the developer can open it on the phone.
- Link each design file as `http://<network address>:3099/design/<worktree folder name>/<path under docs/design>`, such as `http://192.168.1.153:3099/design/run-my-day-app-597/index.html`. The checklist server serves only html, css, png, webp, and svg files under the `docs/design` folder of a worktree in `~/repositories` whose folder name starts with `run-my-day-app`.
- The page lists each decision without a newer answer under "Decisions waiting for you", with a choice for each option letter and a notes field.
- Each `RESULTS decision-<file name>` line means the developer answered in `~/run-my-day-hand-tests/results/decision-<file name>-<time>.md`. Read it at once and act on it.
- In chat, say only that a decision is waiting on the page, with its title.

## After a fix

Run sections 1, 2, and 4 again, copy the steps file to `~/run-my-day-hand-tests/` again, and restart the copy with a fresh database. Rebuild before the walk, so it checks what the developer will see.

## After the merge

The checklist server checks merged pull requests every minute, and cleans up each one that is in the merge queue or has a copy.

- It stops the copy by the process id in its file in `/tmp/test-copy/copies/`, and only when that process runs `start-copy.mts`.
- It removes the worktree with `git worktree remove`, and deletes the branch with `git branch -d`. It drops the pull request from the merge queue and its copy from `/tmp/test-copy/copies.json`. Then it logs `AUTO CLEANUP <pull request>`.
- When git refuses to remove a worktree or delete a branch, the server leaves it, logs `AUTO CLEANUP LEFT`, and lists it under "Left after merges". Look at each one, and remove it once its work is safe.

After a merge that changes more than skill files, the server rebuilds the dev environment on port 3100 from main.

- In the main checkout, it runs `git switch --detach origin/main`, `npm ci`, `npm run build:web`, and `npm run db:migrate`. Then it restarts the `npm run start:server` process that it started itself.
- It logs `AUTO DEV-ENVIRONMENT <commit>`, then `AUTO DEV-ENVIRONMENT READY` or `AUTO DEV-ENVIRONMENT FAILED: <reason>`. Tell the developer about a failure.
- It skips the rebuild while the main checkout has uncommitted changes or has a branch other than main checked out, and logs `AUTO DEV-ENVIRONMENT SKIPPED` once. Keep work in worktrees, so the main checkout stays clean and on main.
- On `AUTO DEV-ENVIRONMENT FETCH FAILED`, check the network and GitHub. The server tries again every minute.
- It cannot restart a port 3100 server that another process started, and reports that the port is in use. Ask the developer to stop that server.
- When the checklist server starts, it runs the same rebuild once, so port 3100 runs main from the start. Stop any port 3100 server you started before the developer starts the checklist server. When another port 3100 server is still listening, the server logs `AUTO DEV-ENVIRONMENT FAILED` once and leaves that server running.
