---
name: plan-ticket
description: Plan a ticket with the developer, from reading its rules and designs to saving the confirmed plan on the ticket. Use as the second piece of the next-ticket skill, or when the developer asks for a plan for a ticket.
---

# Plan a ticket

Write no code in this piece. Work on the ticket's branch, which the `pick-ticket` skill created. When the ticket has no branch, follow steps 5 and 6 of the `pick-ticket` skill first. Save everything in the ticket's working comment, as the `next-ticket` skill describes.

1. Read the ticket and its comments with `tickets show <number> --comments` of the `github` skill, and read each document that the ticket links to. Also list the open tickets that change the same screen or engine, such as an edge case of this feature.
2. Do this before any plan or design. List every entity the ticket touches, including the entity that contains it, such as the task that holds a step. Read the `docs/domain-model` file for each one in full, to its last line. When output is cut off, read the rest before continuing. Read the developer's answers in the ticket comments too. For each existing rule the feature meets, such as repeats, completion, loops, groups, the one-run rule, undo, archive, and offline, say what the combination does. Name each combination the rules do not settle as an open point.
3. Find the design of every screen the ticket adds or changes, and follow it exactly. The design is `docs/design/phone`, with its rules in the `README.md` there. The domain model decides how the app behaves when a design disagrees with it. When a screen has no design, name it as a question.
4. Plan the whole feature as one branch and one pull request, whatever its size. Never split a ticket by size or stack pull requests. Refactoring for its own sake waits for #450. Propose the small tickets from step 1 that could join this ticket as one testable unit.
   - When the ticket's behavior shows only on a screen that another ticket adds, plan the two tickets together.
   - When the ticket needs work from an unmerged ticket, never build on that ticket's branch, because this ticket then cannot open its pull request before the other one merges. Save what you know in the working comment. Then save the link with `blockers add <number> <blocker>` of the `github` skill, tell the developer, and take the ticket off this stream with the `harness-free` skill, which also ends this session. The harness gives the stream another ticket, and picks this one again when the other ticket is closed.
5. Follow the `ask` skill for every open point and question from steps 2 to 4. It says which ones to decide yourself, and which ones to ask. Ask one decision at a time, and wait for every answer. A plan written before its questions are settled comes back to be redone.
6. With those answers, write the plan in the "Plan" section of the working comment. Then write the hand test and the automated steps in the same comment, by following the `hand-test-steps` skill.
7. Show the developer the plan: the hand test and the automated steps, each screen with its design file, each domain file you read in full, each domain rule the plan follows, and each answer it uses. List every choice that you made yourself in one place, each marked `[assumption]`. The plan has no open question.
8. Wait for the developer's own confirmation of the plan before building. Only the developer confirms a plan. A coordinator that starts a builder brings the plan to the developer and never confirms it on the developer's behalf.
9. Rename the "Plan" section of the working comment to "Confirmed plan", and add the date of the developer's confirmation.
