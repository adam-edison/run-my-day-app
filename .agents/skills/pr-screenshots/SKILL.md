---
name: pr-screenshots
description: Take Playwright screenshots of every screen a hand test checks, and show them in the pull request description. Use in the hand-test skill, in the open-pull-request skill, and whenever a screen changes after its screenshots were published.
---

# Pull request screenshots

The developer sees each screen a hand test checks in the pull request description, so the hand test needs no guessing. A temporary end-to-end test takes the screenshots before the pull request opens, and it is never part of the pull request. The screenshots are attached to the pull request, so they never show in its changed files.

## 1. Take the screenshots

- Write one temporary test, `e2e/pr-screenshots.e2e.test.ts`. It opens each screen that the hand test checks, at a viewport of 393 by 659 pixels, and calls `savePullRequestScreenshot` from `e2e/_fixtures/screenshots.ts` once the screen is ready. Never commit it.
- Name each screenshot for its order and what it shows, such as `01-run-screen-with-previous-and-next-step`, because the name becomes its caption. The order number is dropped from the caption.
- Run only this test:

  ```bash
  node_modules/.bin/tsx tools/harness/run-harness-test.script.ts e2e/pr-screenshots.e2e.test.ts
  ```

- Copy the files that match `test-results/*/pr-screenshots/*.png` to `working-files/<number>/pr-screenshots/`, because the next run of a browser test empties `test-results/`. Remove the older screenshots from that folder first.
- Open every copied file, and check that it shows what its name says. Delete each file that shows a screen the hand test does not check, because every remaining file is published.
- Move the test to `working-files/<number>/pr-screenshots.e2e.test.ts` before the pull request opens. When a later fix changes a screen, move it back, take the screenshots again, and move it away again.

## 2. Publish them

- From the root of the branch's worktree, run `node_modules/.bin/tsx .agents/skills/pr-screenshots/publish.mts <pull request> working-files/<number>/pr-screenshots`. It needs version 2.99 or later of the GitHub CLI.
- It attaches every one of those files to the pull request with `gh pr edit --attach`.
- It writes or replaces the "Screenshots" section of the pull request description, between `<!-- pr-screenshots:start -->` and `<!-- pr-screenshots:end -->`. Text outside the markers stays as it is.
- It prints `SCREENSHOT <address>` for each image. Fetch each address with `curl -sL -o /dev/null -w '%{http_code} %{content_type}' <address>`, and check for `200 image/png`.
