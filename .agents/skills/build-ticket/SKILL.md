---
name: build-ticket
description: Build a ticket from the confirmed plan saved on it. Use as the third piece of the next-ticket skill, after the developer confirms the plan.
---

# Build a ticket

1. Read the confirmed plan and every later answer in the ticket's working comment. When the ticket has no plan that the developer confirmed, stop and follow the `plan-ticket` skill.
2. Switch to the ticket's branch, which the `pick-ticket` skill created. Run `git fetch`, and merge `origin/main`. Compare its commits with the plan, and build only what is missing.
   - When the ticket needs work from an unmerged ticket, do what the plan says: wait for that pull request to merge, or build the missing work on this branch and close both tickets with this pull request.
3. Put each corrected domain rule into `docs/domain-model` first. Screen details stay in the automated steps.
4. Build everything that the confirmed plan lists, and nothing it does not list. Follow the design file of each screen exactly. While you build, run only the test file that you work on, as section 1 of the `verify-ticket` skill describes. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
   - When a gap appears during the build, follow the `ask` skill. When the files settle the gap, add the gap and the rule that settles it to the "Answers" section of the working comment. Use the form that the `ask` skill gives, with the file that settles it in place of the developer. Otherwise, stop and report it to the developer.
   - A branch holds only its feature. When a question or finding needs work outside the feature, file it as its own ticket by following the `file-issue` skill. When the feature depends on a missing piece, build that piece on this branch.
5. Commit with Conventional Commit titles. Each commit body explains why the change was made.
6. Push the branch. Then add the "Build finished" section to the working comment, with the branch name and its last commit.
