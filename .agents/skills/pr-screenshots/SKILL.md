---
name: pr-screenshots
description: Take Playwright screenshots of every screen a hand test checks, and show them in the pull request description. Use in step 15 of the next-ticket skill, and whenever a pull request with a screen changes after its screenshots were published.
---

# Pull request screenshots

The developer sees each screen a hand test checks in the pull request description, so the hand test needs no guessing. The screenshots live on the `pr-screenshots` branch, so they never show in a pull request's changed files.

## 1. Take the screenshots

- In the branch's worktree, copy the branch's own end-to-end test of each screen the hand test checks to `e2e/zz-screenshots-<pull request>.e2e.test.ts`. It is a temporary spec, so no screenshot code is committed into the tests.
- Keep its viewport of 393 by 659 pixels. Use only the project's Playwright setup through `npm run test:e2e`, never the Mac's own Chrome or a `channel` option.
- At each screen the hand test checks, wait for the screen to finish opening, then add `await page.screenshot({ path: '/tmp/pr-screenshots/<pull request>/<order>-<what it shows>.png' })`. Name each file for what it shows, such as `01-run-screen-with-previous-and-next-step.png`, because the file name becomes its caption. The order number is dropped from the caption.
- Run `rm -rf /tmp/pr-screenshots/<pull request>`, then run `npm run test:e2e -- e2e/zz-screenshots-<pull request>.e2e.test.ts`.
- Open every screenshot and check that it shows what its name says. Then delete the temporary spec.

## 2. Publish them

- From the repository root, run `node_modules/.bin/tsx .agents/skills/pr-screenshots/publish.mts <pull request> /tmp/pr-screenshots/<pull request>`.
- It commits the images to the `pr-screenshots` branch under `<pull request>/`, in a temporary worktree, and pushes that branch. It never touches the pull request's own branch. The first run creates the branch.
- It writes or replaces the "Screenshots" section of the pull request description, between `<!-- pr-screenshots:start -->` and `<!-- pr-screenshots:end -->`. Text outside the markers stays as it is.
- It prints `SCREENSHOT <address>` for each image. Fetch each address with `curl -sI` and check for `200` and `content-type: image/png`.
- A pull request with no screen gets no screenshots. Its description says it has no screen.
