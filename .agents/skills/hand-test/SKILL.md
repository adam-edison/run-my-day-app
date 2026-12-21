---
name: hand-test
description: Hand a pull request to the developer to test, and fix what they find, until they merge it. Use as the last piece of the next-ticket skill, whenever the developer reports a hand test result or a review comment, and before asking the developer to merge.
---

# Hand test

This piece is a loop. It repeats until the developer merges the pull request.

## 1. Prepare

Ask the developer to test only after this section has run for that branch, every time, including a retest after a fix.

1. In the branch's worktree, run `git fetch` and `git merge origin/main`. Resolve each conflict, run `npm install`, rerun the checks and every test file from section 1 of the `verify-ticket` skill, the end-to-end files included, and push. Main moves while a branch waits, so this run catches a test that the newest main breaks before the developer meets it.
2. Publish screenshots of every screen the hand test checks, by following the `pr-screenshots` skill. When the branch has no screen, say so in the pull request description instead.

When a ticket has no screen of its own, build it together with the ticket that adds the screen.

## 2. Hand over

Report the pull request link, what the branch adds, which checks and test files passed, that the end-to-end test of the automated steps passed, and each finding from the review with its fix. Then give the developer the hand test steps in chat. After a fix, report only what changed and which steps to test again.

## 3. Handle each finding

Never restart the plan for a finding.

1. Follow the `ask` skill before changing any behavior. The finding is either a bug, where the code breaks a rule, or a changed rule.
2. For a changed rule, correct `docs/domain-model` first. Then update the hand test steps, the automated steps, and the pull request description to match.
3. Fix the code and its tests. When a finding needs work outside the feature, file it as its own ticket by following the `file-issue` skill.
4. Follow the `verify-ticket` skill for the parts that the fix affects.
5. Commit, and comment on the ticket with the finding, what was decided, and any changed steps.
6. Return to section 1.

## 4. Ask for the merge

When the developer has no more findings, run `gh pr view <number> --json mergeable` before asking them to merge. When it reports `CONFLICTING`, merge main into the branch as section 1 does, and push. When it reports `UNKNOWN`, run the command again.

The developer reviews and merges the pull request. Never merge a pull request.
