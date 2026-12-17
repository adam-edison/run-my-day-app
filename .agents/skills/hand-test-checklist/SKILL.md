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
- Build the branch with `npm install` and `npm run build:web` in its worktree.
- Choose the next free port of 3200, 3300, 3400, and so on, from `/tmp/test-copy/copies.json`.
- From the worktree, run `node_modules/.bin/tsx <main checkout>/.agents/skills/hand-test-checklist/start-copy.mts <worktree> <port>` in the background, with its output in `/tmp/copy-<number>.log`. It starts a fresh database, the server, and the account hand-test@example.com with the password a-long-test-password.
- Wait for `COPY READY http://localhost:<port>` in the log, after `COPY SIGN-UP http://localhost:<port> 200`.
- When the copy needs a secret, such as the Google settings, the developer starts it, because Claude cannot run Doppler. The first test cases then give each setup task the developer does, with every command to run in a code block, ending with the `doppler run --` command that starts the copy. Put the checklist on the page without waiting for `COPY READY`.
- Every minute, the checklist server merges main into each copy's branch. When a copy's branch has a new commit, from that merge or from its builder, it rebuilds the web app, restarts the copy with its data kept, and pushes its own merge. Act on `COPY CONFLICTS`, `COPY MERGE NEEDS A FIX`, `COPY SKIPPED`, `COPY UPDATE FAILED`, and `COPY RESET` lines at once: send a conflict or a failed check to the branch's builder, and tell the developer when a copy lost its data.
- Put the copy's address in the preconditions, then run the format check again.

## 4. Put the checklist on the page

- Add `"<number>": "http://localhost:<port>"` to `/tmp/test-copy/copies.json`.
- When the checklist server does not answer at http://localhost:3099, start `node_modules/.bin/tsx .agents/skills/hand-test-checklist/checklist-server.mts`, with its output appended to `/tmp/test-copy/checklist-server.log`.
- Copy the steps file to `~/run-my-day-hand-tests/`.
- Run `gh pr ready <number>` for each pull request of the branch.
- Watch for results with the Monitor tool, using the command `tail -n 0 -F /tmp/test-copy/checklist-server.log | grep --line-buffered -E "RESULTS|CHECKS FAILED|CONFLICTS|COPY|Error|EADDRINUSE"` and a timeout of 30 minutes. Start it again each time it ends, while any checklist is on the page. Never use `grep -m 1` here, because `tail` keeps the command running after the first match, so it never reports.

## 5. Act on each result

Each `RESULTS <number>` line means the developer submitted `~/run-my-day-hand-tests/results/<number>-<time>.md`. Read the newest file for that number at once.

- Send each failed case and its notes to the ticket's builder.
- File each ticket a note asks for, with the milestone the note names, and add it to the build order.
- Answer each question a note asks.
- A result's `Screenshot:` lines give the path of each screenshot the developer pasted into that case's notes. Read each one before acting on the case.
- The server keeps each passed case in `~/run-my-day-hand-tests/results/passes/<ticket>.json`, keyed by the case's text. A retest shows only new, changed, and failed cases as waiting, so after a fix, add new cases for what changed and leave passed cases' text alone.
- Each `CONFLICTS <pull request>` line means an open pull request that is not a draft conflicts with main. The server checks every minute and reports each conflicting commit once, and the merge list marks it "Merge conflicts with main". Send it to the ticket's builder to merge main, resolve, renumber any clashing migration, run the full check, and push at once.
- Each `CHECKS FAILED <pull request>` line means a pull request in the merge queue has a failing GitHub check. The server checks the queue every minute and reports each failing commit once, and the page marks it "Checks failing" instead of offering it for merge. Read the failure with `gh pr checks <pull request>` and `gh run view <run id> --log-failed`, and send it to the ticket's builder to fix at once.
- When every case passes and no note asks for a change, add each of the ticket's pull requests to `/tmp/test-copy/merge-queue.json`, in merge order, as `{"number": <pull request>, "reason": "<one plain sentence>"}`. Add a pull request with nothing to test on screen the same way, with a reason that says so. The checklist page lists the open ones under "Ready to merge" with links, and drops each one once it merges.

## Ask the developer a decision

Every question for the developer, including a build plan to confirm, goes on the checklist page, never only in chat.

- Write `~/run-my-day-hand-tests/decisions/<ticket>-<short-name>.md`. Its first line is `# <the question>`. Then give the background, the current code with file and lines, and the proposed change, in short paragraphs. Write each option as a list item that starts `- **A. <option>**`, with its cost, and mark the recommended one.
- Write each link to a local page with the Mac's network address from `ipconfig getifaddr en0`, such as `http://192.168.1.153:3091/`, never `localhost`, so the developer can open it on the phone. Serve design files with `python3 -m http.server <port> --bind 0.0.0.0`.
- The page lists each decision without a newer answer under "Decisions waiting for you", with a choice for each option letter and a notes field.
- Each `RESULTS decision-<file name>` line means the developer answered in `~/run-my-day-hand-tests/results/decision-<file name>-<time>.md`. Read it at once and act on it.
- In chat, say only that a decision is waiting on the page, with its title.

## After a fix

Run sections 1, 2, and 4 again, and restart the copy with a fresh database. Rebuild before the walk, so it checks what the developer will see.

## After the merge

Stop the copy, and remove its entry from `/tmp/test-copy/copies.json`.
