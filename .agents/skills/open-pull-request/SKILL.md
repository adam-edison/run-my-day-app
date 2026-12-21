---
name: open-pull-request
description: Review a verified ticket's branch, push it, and open its draft pull request. Use as the fifth piece of the next-ticket skill.
---

# Open the pull request

Read the ticket's "Verify finished" comment, and check that its commit is on the branch. When the comment is missing, go back to the `verify-ticket` skill.

1. Follow the `review` skill. After its fixes, rerun section 1 of the `verify-ticket` skill and the end-to-end tests that the fixes affect.
2. Commit with Conventional Commit titles. Each commit body explains why the change was made.
3. Push the branch with `git push -u origin <branch>`.
4. Open the pull request as a draft with `gh pr create --draft --head <branch> --title "<ticket title>" --body-file <file>`. The Check workflow skips draft pull requests, so a branch still being fixed spends no Actions minutes. The body states the point first, lists what the branch adds and each review finding with its fix, and ends with `Closes #<number>` for each ticket it finishes.
