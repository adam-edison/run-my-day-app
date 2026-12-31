---
name: build-ticket
description: Build a ticket from the confirmed plan saved on it. Use as the third piece of the next-ticket skill, after the developer confirms the plan.
---

# Build a ticket

1. Read the confirmed plan and every later answer in the ticket's working comment. When the ticket has no plan that the developer confirmed, stop and follow the `plan-ticket` skill.
2. Ask the harness if you can build the ticket now, before you change any code:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-build.script.ts <number>
   ```

   Only one ticket in each area is built at a time, because two tickets that change the same area conflict at every merge. The area is what the `area: ` labels of the ticket name.

   - When it says that the ticket can be built now, continue with the next step.
   - When it says not to build yet, push what you have. Tell the developer in one sentence which ticket this one waits for, and that they can wait. Then end your turn. The harness wakes this chat when you can build, so never check again yourself.

3. Switch to the ticket's branch, which the `pick-ticket` skill created. Run `git fetch`, and merge `origin/main`, so that you build on the tickets that merged while you planned. When main changed something that the plan depends on, correct the plan first, as the `decide` skill describes. Compare the branch's commits with the plan, and build only what is missing.
   - When the ticket turns out to need work from an unmerged ticket, push what you have, and follow the rule for unmerged work in step 4 of the `plan-ticket` skill.
4. Put each corrected domain rule into `docs/domain-model` first. Screen details stay in the automated steps.
5. Build everything that the confirmed plan lists, and nothing it does not list. Follow the design file of each screen exactly. While you build, run only the test file that you work on, as section 1 of the `verify-ticket` skill describes. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
   - When a gap appears during the build, settle it with the `decide` skill and continue. Never stop to ask. The developer sees each new assumption with the hand test.
   - A branch holds only its feature. When a question or finding needs work outside the feature, propose its own ticket by following the `file-issue` skill. When the feature depends on a missing piece, build that piece on this branch.
6. Commit with Conventional Commit titles. Each commit body explains why the change was made.
7. Push the branch. Then add the "Build finished" section to the working comment, with the branch name and its last commit.
