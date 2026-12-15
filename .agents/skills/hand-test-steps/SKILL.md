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
- Number the steps in each file, and start at "Open the app".
- The hand test is one common happy path through the change, in a few steps. The developer judges how it looks, reads, and feels, and whether it works the way they want.
- The automated steps cover the ticket's scope and every edge case that applies, such as undo, a Done task, a deleted item, a phone-width screen, and an error from the server. Give each step one action.
- The automated steps also check the display of each screen the change touches, at desktop and phone width, for the kinds of display bugs found before: content cut off or outside the screen, elements overlapping, a gap under a bar, and text outside its menu or dialog. Use the measuring helpers in `e2e/_fixtures/layout.ts`, and add one when a check needs it.
- Each display check measures both the easiest case and the hardest case. The easiest case is the plain content at 1280 by 800 and 390 by 844. The hardest case is the content that makes the screen tallest or widest, at 360 by 680 and 375 by 660, the visible areas of a 360 by 800 phone in Chrome and a 375 by 812 iPhone in Safari: every optional field and row shown, the longest text the feature can produce, and an error message. For example, the date dialog with a repeat, an end date, and an error, and a task row with the longest repeat text.
- Check layout and sizes in one theme. The theme changes only colors, so ask for both light and dark theme only when the change sets colors.
- Mark each behavior that `docs/domain-model` does not state with `[assumption]`, on its own line under the expected result.
- At the end of the automated steps, list the related open tickets that stay separate.

## Format

- Put the action on the step's numbered line.
- Leave two blank lines, then put the expected result on its own indented line, starting with "Expected:".
- End each step with a blank line, a `---` line, and a blank line.

## Example

```markdown
# Hand test for #199: Choose the due time on a clock dial

1. Open the app, add a task named "Call the bank", open it, and press the clock icon in the Due time field.


   Expected: the "Due time" dialog opens with a round dial and a Set time button.

---

2. Drag the hand to 9:30 and press Set time.


   Expected: the dial is easy to read and to drag, and the Due time field shows 09:30.
   [assumption] The header and its layout follow the archived clock.

---
```
