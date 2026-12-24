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

   It merges the newest `main`, installs the packages, and runs the static checks and every test file that the branch adds or changes. It pushes only when everything passes, and then says whether the pull request can merge. Main moves while a branch waits, so this run catches a test that the newest main breaks before the developer meets it.

   - It can run for longer than 10 minutes, so run it in the background and wait for its end.
   - When it names files with a conflict, resolve them, commit, and run it again.
   - When it names a check that did not pass, read the file with the full output, fix the cause, commit, and run it again. When that file says that the tests did not finish, no test failed, so only run it again.

2. Publish screenshots of every screen the hand test checks, by following the `pr-screenshots` skill. When the branch has no screen, say so in the pull request description instead.
3. When the hand test uses the app, open the app copy of this stream by following the `harness-open-app` skill, and put the address that it prints in the preconditions of the hand test. Do this again after each fix, so that the copy has the fix. A chat that is not a stream of the harness starts the app as `README.md` describes.

## 2. Hand over

Report the pull request link, what the branch adds, which checks and test files passed, that the end-to-end test of the automated steps passed, and each finding from the review with its fix. Then give the developer the hand test steps in chat. Also save the steps to test as `working-files/<number>/hand-test.md`, and open that file in Sublime Text with `subl --background working-files/<number>/hand-test.md`. The flag keeps the focus on the app the developer is using. After a fix, report what changed and which checks passed, and give the full text of each step to test again.

## 3. Handle each finding

Never restart the plan for a finding.

1. Follow the `ask` skill before changing any behavior. A finding is a bug, where the code breaks a rule, a changed rule, a case that no rule covers, or a detail of the screen, such as its look or its wording.
2. For a changed or new rule, correct `docs/domain-model` first. For every changed behavior or screen detail, update the design files, the hand test steps, the automated steps, the ticket's scope, and the pull request description that no longer match.
3. Fix the code and its tests. When a finding needs work outside the feature, add it to the working comment of the open ticket that covers it. When no ticket covers it, file one by following the `file-issue` skill.
4. Follow the `verify-ticket` skill for the parts that the fix affects.
5. Commit with a Conventional Commit title and a body that explains why, and push. Add the finding and what was decided to the "Findings" section of the working comment. Correct any changed steps where they stand in that comment.
6. Return to section 1.

## 4. Ask for the merge

When the developer has no more findings, check that the pull request can merge before asking them to merge:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts pulls can-merge <pull request>
```

When it conflicts with main, run the script from section 1 again. When it says that a check or a review is missing, see that every check passed with `checks list <pull request>`, and then ask for the merge. The rules of `main` ask for an approving review, and only the developer decides about that.

The developer reviews and merges the pull request. Never merge a pull request.
