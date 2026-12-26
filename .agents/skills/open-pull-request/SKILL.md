---
name: open-pull-request
description: Review a verified ticket's branch, push it, and open its pull request. Use as the fifth piece of the next-ticket skill.
---

# Open the pull request

Read the "Verify finished" section of the ticket's working comment, and check that its commit is on the branch. When the section is missing, go back to the `verify-ticket` skill.

1. Follow the `review` skill. After its fixes, rerun the static checks and only the test files that the fixes affect, as section 1 of the `verify-ticket` skill says.
2. Commit with Conventional Commit titles. Each commit body explains why the change was made.
3. For a branch with a screen, take the screenshots with section 1 of the `pr-screenshots` skill, which also removes the temporary test.
4. Push the branch with `git push -u origin <branch>`.
5. Open a normal pull request, never a draft, with this command:

   ```bash
   node_modules/.bin/tsx tools/github/run-github.script.ts pulls open --branch <branch> --title "<ticket title>" --body-file working-files/<number>/pull-request.md
   ```

   The command starts the title with the ticket number of the branch, such as `#817: `, so give the ticket title without the number.

   The body states the point first, lists what the branch adds and each review finding with its fix, and ends with `Closes #<number>` for each ticket it finishes.
