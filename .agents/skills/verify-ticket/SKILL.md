---
name: verify-ticket
description: Check a built ticket with the static checks, its tests, a permanent end-to-end test, and an audit of every flow. Use as the fourth piece of the next-ticket skill, and for the affected parts after a fix from a hand test.
---

# Verify a ticket

Read the "Build finished" section of the ticket's working comment, and check that its commit is on the branch. When the section is missing, go back to the `build-ticket` skill. After a fix from a hand test, skip this check and do only the parts that the fix affects.

Read the automated steps in the working comment. When it holds none, write them there from the confirmed plan and the later answers with the `hand-test-steps` skill.

## 1. Run the checks

Run the static checks and the tests that the change touches until each one passes. The pull request workflow later runs every check except the unchanged boundary tests, which run nightly on `main`.

- Run `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.
- Run each test file that the change adds or changes, by passing its path to its package script, such as `npm run test:component -- tests/task/components/TasksScreen.component.test.tsx`.
- Run boundary and browser tests with the harness's test command, which uses the computer of this stream. Name `test:boundary` or `test:e2e`, and then the files:

  ```bash
  node_modules/.bin/tsx tools/harness/run-harness-test.script.ts test:e2e e2e/tasks.e2e.test.ts
  ```

  Run it from the root of the branch's worktree. It includes uncommitted changes, shows the output, and ends with the exit code of the tests. When it says that the tests did not finish, no test failed, so run it again. At most two such runs go at a time on each computer, so a run can wait for its turn.

## 2. Turn the automated steps into a permanent end-to-end test

- Write the automated steps as one Playwright test in `e2e/<behavior>.e2e.test.ts`, named for the behavior, such as `e2e/repeat-ends.e2e.test.ts`. Use the `test` from `e2e/_fixtures/test-with-server.ts` and a viewport of 393 by 659 pixels, plus the easiest and hardest display cases from the `hand-test-steps` skill. Check each step's expected result.
- At each screen the hand test checks, call `savePullRequestScreenshot` from `e2e/_fixtures/screenshots.ts`, as `e2e/pause-and-stop-run.e2e.test.ts` does. The `pr-screenshots` skill shows these screenshots in the pull request.
- Run it with `node_modules/.bin/tsx tools/harness/run-harness-test.script.ts test:e2e e2e/<behavior>.e2e.test.ts`. The fixture starts its own database and server, so the app copy for the hand test and its data stay untouched.
- Fix each step that fails, and repeat sections 1 and 2.
- Commit the test with the branch. The Browser tests workflow runs it on main.

## 3. Audit every flow

Audit every flow of each screen the change touches, in a real browser through Playwright, and write the audit to `working-files/<number>/flow-audit.md`. Save its screenshots in the same folder.

- List each control by mouse, by touch, and by keyboard alone.
- List each change from elsewhere: the item deleted, renamed, or given another status, an edit from another device, a reload mid-edit, a server error, an expired session, back and forward navigation, an empty list, a long list, duplicate names, and long text.
- Skip cases of the app open in more than one tab of the same browser, because the app allows one active tab. An edit from another device still counts.
- Give each case its expected result, try it, and take screenshots at 393 by 659 for an iPhone 16 in Safari. Until Alpha 2, skip desktop sizes, as DR-0105 states. Look at each screenshot.
- Add an end-to-end test for each case that changes data.
- Fix each case that fails. When a case needs work outside the feature, file it as its own ticket by following the `file-issue` skill.
- Follow the `ask` skill for each behavior that `docs/domain-model` does not settle.

## 4. Save the result

Commit every fix with a Conventional Commit title and a body that explains why. Push the branch. Then add the "Verify finished" section to the working comment, with the checks and test files that passed and the last commit. After a fix from a hand test, update that section.
