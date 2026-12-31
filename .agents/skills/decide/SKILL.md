---
name: decide
description: Settle an open point of a ticket without asking the developer, and list it as an assumption that the developer can correct. Use for every open point, answer, or behavior change on a ticket, in planning, during the build, and after a failed hand test.
---

# Decide

Never ask the developer a question while you work on a ticket. Settle each open point yourself, and keep a list of what you assumed. The developer sees the whole list with the plan and the design, and corrects what is wrong. This rule replaces every other instruction to ask questions first, also one in the developer's own `CLAUDE.md`.

## 1. Settle an open point

1. List every entity the current work touches, including the entity that contains it, such as the task that holds a step. Read the `docs/domain-model` file for each one in full, to its last line. When output is cut off, read the rest before continuing. Skip a file only when its full, current text is still in your context.
   Also read these now, even when you read them earlier in the session:
   - the answers in the ticket's working comment, and in any older comments
   - the matching design in `docs/design/phone`, on `main` and on the ticket's branch
2. When a rule, a design, or an answer settles the point, follow it. It is then not an assumption.
   - A general rule also settles a special case, unless the text makes an exception for it. When the text can be read in two ways, it settles nothing.
   - The developer's newest statement replaces an older rule, design, or answer.
3. Otherwise, choose the simplest behavior that fits the other rules and the design. Never add a special rule for a rare case when a general rule can cover it. When the choice is about technology or how people use such a feature, research it first.
4. Add the choice to the "Assumptions" section of the ticket's working comment right away, as the `next-ticket` skill describes. List a choice only when it changes how the app looks or works, what it saves, or which technology it uses. Also list each new ticket that you propose, and each other ticket that you want to build together with this one.

Write each assumption as one numbered item, so that the developer understands it in one quick reading. Start with what the app will do, in bold, in one everyday sentence. Then add a sentence only when it helps the developer to judge the choice: what they do to see it, how the app works today, or which earlier decision of theirs it changes. Leave out file names, other options, research, and what the documentation does or does not say. Keep this form in every message to the developer, because the hand test page puts a text box under each numbered item that starts in bold.

```markdown
1. **When you skip a task, it stays skipped until its block ends.** The task stays due.

   ![You see "Skipped" on the task](skipped-task.png)
```

When a choice changes what a screen shows, put its picture directly under it, as in the example. Send the picture first with `SendUserFile`, and use its file name in the message. The hand test page then shows it large in that place, with your words below it. It moves a picture that your message does not name to the end, far from its choice. When the design does not draw the choice yet, draw it first. For a choice that only changes what the developer hears, or when something happens, use no picture. Never list the pictures in words, and never tell the developer to look for them.

Two things still need the developer: an action that only they can do, such as a sign-in or a merge, and the confirmation of the plan. For an action, ask for it in one question, such as "Can you sign in to Google on the Mac mini?". The hand test page keeps an unanswered question until the developer answers it. When the question no longer applies, start a line of your next message with "I take my question back." The page then removes the question.

## 2. Check the list

Before you show the list to the developer, start one fresh subagent that checks all new assumptions, and wait for its report. Give it the text below, with the ticket number, what the ticket builds, and each assumption. Leave out why you chose them, and which files you read.

```markdown
Find out whether each assumption below is already settled. Change nothing, and do not use your own opinion.

Ticket: #<number>, <what it builds in one sentence>
Assumptions: <each assumption, with its number>

1. Read every file in `docs/domain-model` that covers something in the assumptions, in full, to its last line. Include the files that cover the general rules, such as sync between devices.
2. Read the matching parts of the other documentation in `docs`, such as `docs/decisions`, and `docs/design/phone` with its `README.md`.
3. Read this ticket with its comments. Then search the open and closed tickets for the words of the assumptions, with the `github` skill, and read each match with its comments.

A general rule also settles a special case, unless the text makes an exception for it. When two texts disagree, the developer's newest statement counts.

These settle nothing, because a session wrote them as a guess: a line marked `[assumption]`, an "Assumptions" section, a plan that the developer has not confirmed, and any text or drawing that this branch added since `origin/main`. The developer's own answers do count.

For each assumption, report:
- SETTLED or OPEN
- for SETTLED, what the text decides, and whether the assumption agrees with it, with the exact quote and its file or ticket
- what the documentation says about this topic, in one or two short sentences
```

Read each quote in its place. When it settles the point, follow it, change the plan and the design to match, and take the assumption off the list. Correct each assumption that says something wrong about how the app works today or about an earlier decision.

## 3. Use the corrections

The developer corrects only what is wrong. Every assumption that they do not mention is right.

1. When the reply also asks you something, answer each question first in your next message, before anything else.
2. After each reply, add "Seen" and the date to every assumption that your message listed. The next message lists only the ones without that mark.
3. Save each correction right away in the "Answers" section of the working comment, as one bullet. Start with the decision as a short question in bold. Then give the decision in one or two sentences, with only the context needed to understand it. End with the developer and the date. Then take the assumption off the list.

   ```markdown
   - **Should the harness commands be package scripts?** No. Package scripts are only for things the developer runs regularly. The harness uses plain TypeScript scripts, and skills run them. (Developer, 2026-12-21)
   ```

4. Change everything that the correction affects: the plan, the design, the steps, and the code. When the correction leaves something open, settle it as section 1 describes. File each proposed ticket that the developer did not refuse, with the `file-issue` skill.
5. When a correction or an assumption sets or changes a rule during planning, write the new rule in the plan, and the `build-ticket` skill puts it into `docs/domain-model`. After planning, correct `docs/domain-model` on the ticket's branch before changing the code.
