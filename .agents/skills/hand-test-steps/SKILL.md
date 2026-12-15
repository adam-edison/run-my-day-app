---
name: hand-test-steps
description: Write the developer's hand test steps for a ticket in /tmp/test-steps-<number>.md. Use in step 5 of the next-ticket skill, and whenever a hand test steps file is written or changed.
---

# Hand test steps

Write the hand test in `/tmp/test-steps-<number>.md`, where `<number>` is the ticket number.

## Content

- Start the title with "Hand test for #<number>:", followed by the ticket title.
- Write two parts, each with its own numbered steps that start at "Open the app": "## Automated steps" and "## Hand test".
- The automated steps cover the ticket's scope and every edge case that applies, such as undo, a Done task, a deleted item, a phone-width screen, and an error from the server. They become a permanent end-to-end test, in step 9 of the next-ticket skill. Give each step one action.
- The automated steps also check the display of each screen the change touches, at desktop and phone width, for the kinds of display bugs found before: content cut off or outside the screen, elements overlapping, a gap under a bar, and text outside its menu or dialog. Use the measuring helpers in `e2e/_fixtures/layout.ts`, and add one when a check needs it.
- The hand test is one common happy path through the change, in a few steps. The developer judges how it looks, reads, and feels, and whether it works the way they want.
- Check layout and sizes in one theme. The theme changes only colors, so ask for both light and dark theme only when the change sets colors.
- Mark each behavior that `docs/domain-model` does not state with `[assumption]`, on its own line under the expected result.
- After the steps, list the nearby cases that need no step, and the related open tickets that stay separate.

## Format

- Put the action on the step's numbered line.
- Leave two blank lines, then put the expected result on its own indented line, starting with "Expected:".
- End each step with a blank line, a `---` line, and a blank line.

## Example

```markdown
# Hand test for #199: Choose the due time on a clock dial

## Automated steps

1. Open the app and sign in.


   Expected: the Tasks screen shows.

---

2. Add a task named "Call the bank" and open it.


   Expected: the task editor shows empty Due date and Due time fields.

---

3. Press the clock icon in the Due time field.


   Expected: the "Due time" dialog opens with a round dial and a Set time button.
---

## Hand test

1. Open the app, open a task, and press the clock icon in the Due time field.


   Expected: the dial is easy to read and to drag, on a desktop and on a real phone.
   [assumption] The header and its layout follow the archived clock.

---
```
