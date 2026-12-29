---
name: hand-test-steps
description: Write the developer's hand test steps and the automated steps for a ticket in the ticket's working comment. Use in the plan-ticket skill, and whenever either set of steps is written or changed.
---

# Hand test steps

Write two sections in the ticket's working comment, as the `next-ticket` skill describes. When the steps change, edit them in place.

- The hand test section holds only the developer's hand test.
- The automated steps section holds the automated steps, which become tests in the `verify-ticket` skill.

## Content

- Start each section with the heading `## Hand test for #<number>:` or `## Automated steps for #<number>:`, followed by the ticket title.
- Number the steps in each section. The automated steps start at "Open the app", and the hand test starts with its setup.
- The hand test is one common happy path through the change, in a few steps. The developer judges how it looks, reads, and feels, and whether it works the way they want.
- The automated steps cover the ticket's scope and every edge case that applies, such as undo, a Done task, a deleted item, a phone-width screen, and an error from the server. Give each step one action.
- The automated steps leave out cases of the app open in more than one tab of the same browser until Alpha 2. A case from another device still counts.
- The automated steps also check the display of each screen the change touches, at phone width, for the kinds of display bugs found before: content cut off or outside the screen, elements overlapping, a gap under a bar, and text outside its menu or dialog. These checks join an existing end-to-end test, as section 2 of the `verify-ticket` skill says. Use the measuring helpers in `e2e/_fixtures/layout.ts`, and add one when a check needs it.
- Each display check measures both the easiest case and the hardest case. Both cases use 393 by 659, the visible area of an iPhone 16 in Safari with its toolbars showing. Until Alpha 2, no check uses a desktop size, as DR-0105 states. The easiest case is the plain content. The hardest case is the content that makes the screen tallest or widest: every optional field and row shown, the longest text the feature can produce, and an error message. For example, the date dialog with a repeat, an end date, and an error, and a task row with the longest repeat text.
- Check layout and sizes in one theme. The theme changes only colors, so ask for both light and dark theme only when the change sets colors.
- Mark each behavior that `docs/domain-model` does not state with `[assumption]`, on its own line under the expected result. Also add it to the "Assumptions" section, as the `decide` skill describes.
- At the end of the automated steps, list the related open tickets that stay separate.

## Format

The hand test is a list of test cases, in the form a quality engineer runs by hand. The developer gives each test case one result on the hand test page. The script that puts the test on the page refuses a setup in a paragraph, a test case with no steps or no expected results, a goal joined with "and", and a step with two actions.

- Under the title, a numbered "Setup:" list holds everything that the developer does before the first test case, such as the window size, the sign-in, and a folder to add. Each thing is its own step, never a paragraph. The hand test page shows these steps as the first steps of the first test case to do.
- The setup has no step that opens the app, because the page adds that step with a button.
- The setup holds only actions. Never list what the account already holds, because the steps name each item when the developer needs it.
- Each test case starts with a `### <number>. <short goal>` heading.
- Each test case checks one behavior. A goal that needs "and", such as "Open an included routine and come back", becomes two test cases.
- Its "Steps:" list is numbered. Each step says the result to reach, such as `Set "Work" to 20 seconds.` It never says where to click, what the button is called, or which keys to press.
- Each thing that the developer sets is its own step.
- Text the developer types that is longer than a few words, such as notes or a Markdown sample, goes in a fenced code block under its step, so the developer pastes it.
- Its "Expected:" list follows, with one checkable fact per bullet, checked after the last step.
- The cases read as one continuous flow. The Expected list says everything on the screen that the next case depends on, such as `"Set Break" is below the group, not inside it.` The next case starts from there, so it has no line about its starting state.
- An `[assumption]` goes in the Expected list as its own bullet.
- A step that undoes a test setting, such as turning off network throttling or clearing a time zone override, goes in its own test case at the end of the hand test. It is never a note inside another case.

## Example

```markdown
## Hand test for #85: Group steps, and loop a group

Setup:
1. Use a window of 393 by 659 pixels.
2. Sign in as hand-test@example.com with the password a-long-test-password.

### 1. Add a task with three steps

Steps:
1. Create a new task called "Tabata".
2. Add 3 steps: "Work", "Rest", "Set Break".

Expected:
- The "Steps" list shows "Work", "Rest", and "Set Break".
- Each step is "5 min" long.

### 2. Shorten two steps

Steps:
1. Set "Work" to 20 seconds.
2. Set "Rest" to 10 seconds.

Expected:
- The "Steps" heading shows "3 steps · 5 min 30 s".

### 3. Group two steps

Steps:
1. Put the existing steps "Work" and "Rest" into a group.

Expected:
- "Group 1" contains "Work" and "Rest", and shows "30 s".
- "Set Break" is below the group, not inside it.
- [assumption] A new group is named "Group" followed by the next free number in the task.
```
