---
name: hand-test
description: Hand a pull request to the developer to test, and fix what they find, until they merge it. Use as the last piece of the next-ticket skill, whenever the developer reports a hand test result or a review comment, and before asking the developer to merge.
---

# Hand test

This piece is a loop. It repeats until the developer merges the pull request. Start by reading the pull request and the ticket's working comment. When the developer has already reported a finding, start at section 3.

Read the hand test steps in the working comment.

## 1. Prepare

Ask the developer to test only after this section has run for that branch, every time, including a retest after a fix.

1. In the branch's worktree, run this script:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-prepare.script.ts
   ```

   It installs the packages, and runs the static checks and the tests of the branch, which are the files that it added or changed and the ones that failed. It pushes only when everything passes, and then says whether the pull request can merge.

   It does not merge `main`, and you never merge `main` here either, not even when the pull request conflicts with it. Main moves many times while a ticket waits, so section 4 merges it once, after the developer passed the test. While the pull request has a conflict, GitHub runs no checks for it, so never wait for them here.

   - It can run for longer than 10 minutes, so run it in the background and wait for its end.
   - When it names a check that did not pass, read the file with the full output, fix the cause, commit, and run it again. When that file says that the tests did not finish, no test failed, so only run it again.

2. Publish the screenshots with section 2 of the `pr-screenshots` skill. When a fix changed a screen, take them again first. When the branch has no screen, say so in the pull request description instead.
3. Set up the data that the hand test needs, because a new app copy has only the hand test account and an empty database. Skip this step when the hand test does not use the app.
   - Open the app copy of this stream with the `harness-open-app` skill.
   - Add everything that the setup and the steps expect to be there already, such as routines, tasks, and their steps, to the hand test account. `e2e/_fixtures/routine-run.ts` shows the requests that add tasks and routines. Leave to the developer only what you cannot add, such as their own Google calendar, and make each of those a step of the "Setup:" list.
   - Sign in to the app copy as the hand test account in a real browser. Check that the screens show each of those items. Never put the hand test on the page while one is missing.
   - Before a retest, do this step again, because the earlier test can have changed the data.
4. Put the hand test on the hand test page, from the branch's worktree:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-publish.script.ts
   ```

   It reads the "Hand test" section of the working comment, and prints the address of the test. The page then opens the app copy of this stream, and opens it again after each fix.

   - When it names a problem in the hand test, correct the working comment and run it again.
   - Add `--without-app` when the hand test does not use the app.
   - After a fix, the page asks for each test case whose text changed. Add `--again <number>` for each other test case that the fix affects.
   - A chat that is not a stream of the harness cannot use the page. It starts the app and shares it with `npm run share:start`, as "Open the web app on a phone" in `README.md` describes. Then it gives the developer the Tailscale address and the hand test steps in chat.

## 2. Hand over

The developer must know from the first sentence what to do. Start with "Please test #<number>: <address>", with the address that the script printed. The address is the only way to the test, so put it in every message that asks for the test.

When some assumptions are new, check them first, as section 2 of the `decide` skill describes. Then show them one at a time, as section 1 of that skill describes. Ask for the test only after the developer has seen every assumption.

When a step of the hand test connects or uses Google Calendar, always give the developer the steps to add the address of the app copy to Google, before you ask for the test. Google refuses the connection with "Error 400: redirect_uri_mismatch" when that address is missing, and each stream has its own address. Do this in its own message:

1. Sign in to the app copy in a real browser, and press "Connect Google Calendar". Read `redirect_uri` and `client_id` from the address of the request to `accounts.google.com`. Never guess them.
2. Send a picture of where the address goes, and then these steps, with the real values filled in:
   1. A link that opens the client: `https://console.cloud.google.com/auth/clients/<client_id>?project=<the number before the first hyphen of the client_id>`.
   2. Under "Authorized redirect URIs", press "Add URI".
   3. Paste the full `redirect_uri`, which you give alone in a code block.
   4. Press "Save".
3. Say that Google can take from 5 minutes to a few hours to accept the address, and ask the developer to tell you when they saved it. When Google already accepts the address, say that they can skip the steps, and ask for the test in the same message.
4. After they saved it, press "Connect Google Calendar" again until Google no longer shows the error. Then ask for the test.

The address is a local network address, so give it only in this chat, and never on GitHub.

When a note of the developer asks something, answer it first, before the sentence above.

After a fix, add one short bullet for each thing that changed. Say what the developer does and what they then see.

Ask nothing else. When you wonder whether another part of the app should change too, choose the answer yourself and list it as an assumption. Never repeat the test steps. The pull request description holds the checks that passed, the findings of the review, and each behavior that no test checks, so leave them out of the message.

The developer marks each test case on the page. When they submit the test, the page stays open, and the harness wakes this chat with every result, note, and screenshot path. Read each screenshot before handling its test case.

A branch that waits for its hand test stays as it is when `main` moves, also when the newest `main` conflicts with it, so the developer can always test it. When the branch has a commit that is not on GitHub, the harness runs the script of section 1 again. When that fails, or when the app copy does not start, the harness wakes this chat with the reason.

## 3. Handle each finding

Never restart the plan for a finding.

1. Follow the `decide` skill before changing any behavior, and never answer a finding with a question. A finding is a bug, where the code breaks a rule, a changed rule, a case that no rule covers, or a detail of the screen, such as its look or its wording.
2. For a changed or new rule, correct `docs/domain-model` first. For every changed behavior or screen detail, update the design files, the hand test steps, the automated steps, the ticket's scope, and the pull request description that no longer match.
3. Fix the code and its tests. When a finding needs work outside the feature, add it to the working comment of the open ticket that covers it. When no ticket covers it, file one by following the `file-issue` skill.
4. Follow the `verify-ticket` skill for the parts that the fix affects.
5. Commit with a Conventional Commit title and a body that explains why, and push. Add the finding and what was decided to the "Findings" section of the working comment. Correct any changed steps where they stand in that comment.
6. Return to section 1.

## 4. Ask for the merge

When the developer has no more findings, merge the newest `main` once. In the branch's worktree, run this script:

```bash
node_modules/.bin/tsx tools/harness/run-harness-prepare.script.ts --merge-main
```

It merges the newest `main`, and then does the same as in section 1. Run it in the background too.

- When it names files with a conflict, resolve them, commit, and run it again.
- When the solution of a conflict changes what the developer tested, return to section 1, and ask for those test cases again.

Then wait for the checks with `checks wait <pull request> --minutes 25`, and check that the pull request can merge:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts pulls can-merge <pull request>
```

Never run the script again only because `main` moved. Run it again when the pull request conflicts with `main`. Ask for the merge only when every check passed. Ask with the sentence "Can you approve and merge pull request #<number>?", with the address of the pull request, and ask nothing else in that message. Until the merge, the harness wakes this chat when a check fails, or when a newer main conflicts with the branch. The rules of `main` ask for an approving review, and only the developer decides about that.

The developer reviews and merges the pull request. Never merge a pull request. After the merge, follow the "Finish the ticket" section of the `next-ticket` skill.
