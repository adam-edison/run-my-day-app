---
name: hand-test-steps
description: Write the developer's hand test steps for a ticket in /tmp/test-steps-<number>.md. Use in step 5 of the next-ticket skill, and whenever a hand test steps file is written or changed.
---

# Hand test steps

Write the hand test in `/tmp/test-steps-<number>.md`, where `<number>` is the ticket number.

## Content

- Start the title with "Hand test for #<number>:", followed by the ticket title.
- Number the steps, and start at "Open the app".
- Check only what a person has to judge: how the change looks, reads, and feels, on one real path through the ticket's scope. Automated tests check the rules, such as validation, reload, undo, History entries, and server errors, so leave those out.
- Keep to about five steps. Put the actions of one path into one step when only its end result needs judging.
- Include a phone-width step when the change adds or moves anything on screen.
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

1. Open the app and sign in.


   Expected: the Tasks screen shows.

---

2. Add a task named "Call the bank" and open it.


   Expected: the task editor shows empty Due date and Due time fields.

---

3. Press the clock icon in the Due time field.


   Expected: the "Due time" dialog opens with a round dial and a Set time button.
   [assumption] The header and its layout follow the archived clock.

---
```
