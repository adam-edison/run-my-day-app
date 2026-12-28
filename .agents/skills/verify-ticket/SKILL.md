---
name: verify-ticket
description: Check a built ticket with the static checks, the tests of its branch, and an audit of every flow. Use as the fourth piece of the next-ticket skill, and for the affected parts after a fix from a hand test.
---

# Verify a ticket

Read the "Build finished" section of the ticket's working comment, and check that its commit is on the branch. When the section is missing, go back to the `build-ticket` skill. After a fix from a hand test, skip this check and do only the parts that the fix affects.

Read the automated steps in the working comment. When it holds none, write them there from the confirmed plan and the later answers with the `hand-test-steps` skill.

## 1. Run the checks

Run the static checks until each one passes: `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.

Then run the tests with this script, from the root of the branch's worktree. It is the only way to run a test. A hook blocks every other way, for every agent.

```bash
node_modules/.bin/tsx tools/harness/run-harness-test.script.ts
```

The script finds the test files itself: each one that the branch added or changed, and each one that failed on this computer or in the newest checks of the branch on GitHub. It includes uncommitted changes, shows the output, and ends with the exit code of the tests. It refuses every other test file, because GitHub runs those.

- While you build or fix, give it the path of the one test file that you work on.
- Before the pull request, run it once without a path. That is the only full run.
- After a fix, run it with `--failed`, or with the paths of the test files that the fix affects.
- When it says that the tests did not finish, no test failed, so run it again. One run goes at a time on the Mac mini and two on the MacBook Pro, so a run can wait for its turn.

## 2. Turn the automated steps into tests

Write a test for each automated step at the first level of this list that can check it:

1. A unit test, for a rule or a calculation.
2. A component test, for what a screen shows and what it does with each answer of the server. A component test can open a whole screen with a fake server.
3. A boundary test, for the database, the API, or an outside service.

A ticket never adds an end-to-end test, not even when its text asks for one or for Playwright. The whole app keeps fewer than 20 of them.

- Add a layout check to an existing end-to-end test that checks layout. When none opens the new screen, let one of them open it.
- Check a reload with the unit or component test of what the app saves and reads again.
- When none of the three levels can check something else, such as dragging with real touch, leave it without a test. Name the behavior in the "Verify finished" section, and say why no level can check it. The developer sees it with the hand test.
- An end-to-end test uses the `test` from `e2e/_fixtures/test-with-server.ts` and a viewport of 393 by 659 pixels. The fixture starts its own database and server, so the app copy for the hand test and its data stay untouched.
- Never keep an end-to-end test only for its screenshots. The `pr-screenshots` skill takes them with a temporary test.
- Commit the tests with the branch.

## 3. Audit every flow

Audit every flow of each screen the change touches, and write the audit to `working-files/<number>/flow-audit.md`.

- List each control by mouse, by touch, and by keyboard alone.
- List each change from elsewhere: the item deleted, renamed, or given another status, an edit from another device, a reload mid-edit, a server error, an expired session, back and forward navigation, an empty list, a long list, duplicate names, and long text.
- Skip cases of the app open in more than one tab of the same browser, because the app allows one active tab. An edit from another device still counts.
- Give each case its expected result, and name the test that checks it. When no test does, add one at the first level of section 2 that can.
- Fix each case that fails. When a case needs work outside the feature, propose its own ticket by following the `file-issue` skill.
- Follow the `decide` skill for each behavior that `docs/domain-model` does not settle.

## 4. Save the result

Commit every fix with a Conventional Commit title and a body that explains why. Push the branch. Then add the "Verify finished" section to the working comment, with the checks and test files that passed and the last commit. After a fix from a hand test, update that section.
