---
name: pr-screenshots
description: Take Playwright screenshots of every screen a hand test checks, and show them in the pull request description. Use in the hand-test skill, and whenever a pull request with a screen changes after its screenshots were published.
---

# Pull request screenshots

The developer sees each screen a hand test checks in the pull request description, so the hand test needs no guessing. The screenshots come only from committed end-to-end tests that the branch adds or changes. They are attached to the pull request, so they never show in its changed files and need no branch.

## 1. Take the screenshots

- Check that the branch's own end-to-end tests call `savePullRequestScreenshot` from `e2e/_fixtures/screenshots.ts` once at each screen the hand test checks, as `e2e/pause-and-stop-run.e2e.test.ts` does. Add each missing call to the test, then commit and push it. Never write a separate test for the screenshots.
- Make each call after the checks that show the screen is ready, at a viewport of 393 by 659 pixels.
- Name each screenshot for its order and what it shows, such as `01-run-screen-with-previous-and-next-step`, because the name becomes its caption. The order number is dropped from the caption. The numbers count within one test, because the pull request groups the screenshots by test.
- Run all of those test files in one command, such as `node_modules/.bin/tsx tools/harness/run-harness-test.script.ts test:e2e e2e/pause-and-stop-run.e2e.test.ts e2e/stop-run-flows.e2e.test.ts`. The command brings `test-results/` back from the Mac mini. Each run empties `test-results/`, so a second command removes the screenshots of the first. Use only the project's Playwright setup, never the Mac's own Chrome or a `channel` option.
- Open every file that matches `test-results/*/pr-screenshots/*.png`, and check that it shows what its name says. Delete each file that shows a screen the hand test does not check, because every remaining file is published.

## 2. Publish them

- From the root of the branch's worktree, run `node_modules/.bin/tsx .agents/skills/pr-screenshots/publish.mts <pull request>`. It needs version 2.99 or later of the GitHub CLI.
- It attaches every one of those files to the pull request with `gh pr edit --attach`.
- It writes or replaces the "Screenshots" section of the pull request description, between `<!-- pr-screenshots:start -->` and `<!-- pr-screenshots:end -->`. Text outside the markers stays as it is.
- It prints `SCREENSHOT <address>` for each image. Fetch each address with `curl -sL -o /dev/null -w '%{http_code} %{content_type}' <address>`, and check for `200 image/png`.
