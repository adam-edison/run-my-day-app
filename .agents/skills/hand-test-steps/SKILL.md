---
name: hand-test-steps
description: Write the developer's hand test steps for a ticket in /tmp/test-steps-<number>.md, and the automated steps in /tmp/automated-steps-<number>.md. Use in step 5 of the next-ticket skill, and whenever either file is written or changed.
---

# Hand test steps

Write two files, where `<number>` is the ticket number:

- `/tmp/test-steps-<number>.md` holds only the developer's hand test.
- `/tmp/automated-steps-<number>.md` holds the automated steps, which become a permanent end-to-end test in step 9 of the next-ticket skill.

## Content

- Start each title with "Hand test for #<number>:" or "Automated steps for #<number>:", followed by the ticket title.
- Number the steps in each file. The automated steps start at "Open the app", and the hand test starts with its preconditions.
- The hand test is one common happy path through the change, in a few steps. The developer judges how it looks, reads, and feels, and whether it works the way they want.
- The automated steps cover the ticket's scope and every edge case that applies, such as undo, a Done task, a deleted item, a phone-width screen, and an error from the server. Give each step one action.
- The automated steps leave out cases of the app open in more than one tab of the same browser until Alpha 2. A case from another device still counts.
- The automated steps also check the display of each screen the change touches, at phone width, for the kinds of display bugs found before: content cut off or outside the screen, elements overlapping, a gap under a bar, and text outside its menu or dialog. Use the measuring helpers in `e2e/_fixtures/layout.ts`, and add one when a check needs it.
- Each display check measures both the easiest case and the hardest case. Both cases use 393 by 659, the visible area of an iPhone 16 in Safari with its toolbars showing. Until Alpha 2, no check uses a desktop size, as DR-0105 states. The easiest case is the plain content. The hardest case is the content that makes the screen tallest or widest: every optional field and row shown, the longest text the feature can produce, and an error message. For example, the date dialog with a repeat, an end date, and an error, and a task row with the longest repeat text.
- Check layout and sizes in one theme. The theme changes only colors, so ask for both light and dark theme only when the change sets colors.
- Mark each behavior that `docs/domain-model` does not state with `[assumption]`, on its own line under the expected result.
- At the end of the automated steps, list the related open tickets that stay separate.

## Format

The hand test is a list of test cases, in the form a quality engineer runs by hand.

- Under the title, a "Preconditions:" line says where to open the app, at what window size, and how to sign in.
- Each test case starts with a `## <number>. <short goal>` heading.
- Each test case checks one behavior. A goal that needs "and", such as "Open an included routine and come back", becomes two test cases.
- Its "Steps:" list is numbered, with exactly one action per step, such as one press, one typed text, or one reload.
- A step names what it presses whenever the pressed text doesn't say it, such as `Press the existing task "Make bed" in the suggestions under the field.`
- A step names each field or control by the text the developer sees on it, its label or its grey hint text, and by where it sits on the page, such as `Click the "Add a task" field at the top of the Tasks page.` A step never uses a name the screen doesn't show, such as "the box's field" or "the add field".
- Text the developer types that is longer than a few words, such as notes or a Markdown sample, goes in a fenced code block under its step, so the developer pastes it.
- Its "Expected:" list follows, with one checkable fact per bullet. The test case has one expected result, checked after its last step.
- An `[assumption]` goes in the Expected list as its own bullet.
- A step that undoes a test setting, such as turning off network throttling or clearing a time zone override, goes in its own test case at the end of the file. It is never a note inside another case.

## Before the developer tests

- In the branch's worktree, run `npm install` and `npm run build:web`.
- Start a test copy from the repository root with `node_modules/.bin/tsx .agents/skills/hand-test-steps/start-copy.mts <worktree> <port>`, as a background command. It has a fresh database and the account hand-test@example.com. It is ready when it prints `COPY READY`.
- When the copy needs a secret, such as the Google settings, give the developer the `doppler run --` command that starts it.
- Follow the hand test in a browser against the copy. Check every quoted text and every expected result, and fix the steps or the code until they match.
- Stop the copy after the developer finishes the hand test. Stopping it deletes its database.

## Example

```markdown
# Hand test for #199: Choose the due time on a clock dial

Preconditions: Open http://localhost:3100 and sign in as hand-test@example.com with the password a-long-test-password.

## 1. Open the clock dial

Steps:
1. Type "Call the bank" in the add field and press Enter.
2. Open the "Call the bank" task.
3. Press the clock icon in the Due time field.

Expected:
- The "Due time" dialog opens with a round dial and a Set time button.

## 2. Set a time on the dial

Steps:
1. Drag the hand to 9:30.
2. Press Set time.

Expected:
- The dial is easy to read and to drag.
- The Due time field shows 09:30.
- [assumption] The header and its layout follow the archived clock.
```
