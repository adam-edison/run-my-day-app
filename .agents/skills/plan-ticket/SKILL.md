---
name: plan-ticket
description: Plan a ticket with the developer, from reading its rules and designs to saving the confirmed plan on the ticket. Use as the second piece of the next-ticket skill, or when the developer asks for a plan for a ticket.
---

# Plan a ticket

Write no code in this piece. Work on the ticket's branch, which the `pick-ticket` skill created. When the ticket has no branch, follow steps 5 and 6 of the `pick-ticket` skill first. Save everything in the ticket's working comment, as the `next-ticket` skill describes.

1. Read the ticket and its comments with `tickets show <number> --comments` of the `github` skill, and read each document that the ticket links to. Also list the open tickets that change the same screen or engine, such as an edge case of this feature.
2. Do this before any plan or design. List every entity the ticket touches, including the entity that contains it, such as the task that holds a step. Read the `docs/domain-model` file for each one in full, to its last line. When output is cut off, read the rest before continuing. Read the developer's answers in the ticket comments too. For each existing rule the feature meets, such as repeats, completion, loops, groups, the one-run rule, undo, archive, and offline, say what the combination does. Each combination that the rules do not settle is an open point.
3. Find the design of every screen the ticket adds or changes, and follow it exactly. The design is `docs/design/phone`, with its rules in the `README.md` there. The domain model decides how the app behaves when a design disagrees with it. When a screen or a part of it has no design, draw it in the mockup in `docs/design/phone`, by the rules in its `README.md`, and take its pictures in both themes. Commit the drawing to the ticket's branch and push it.
4. Plan the whole feature as one branch and one pull request, whatever its size. Never split a ticket by size or stack pull requests. Refactoring for its own sake waits for #450. Propose the small tickets from step 1 that could join this ticket as one testable unit.
   - When the ticket's behavior shows only on a screen that another ticket adds, plan the two tickets together.
   - When the ticket needs work from an unmerged ticket, never build on that ticket's branch, because this ticket then cannot open its pull request before the other one merges. Save what you know in the working comment. Then save the link with `blockers add <number> <blocker>` of the `github` skill, tell the developer, and take the ticket off this stream with the `harness-free` skill, which also ends this session. The harness gives the stream another ticket, and picks this one again when the other ticket is closed.
5. Settle every open point from steps 2 to 4 with the `decide` skill, without asking the developer.
6. Write the plan in the "Plan" section of the working comment. Then write the hand test and the automated steps in the same comment, by following the `hand-test-steps` skill.
7. Check the list of assumptions, as section 2 of the `decide` skill describes.
8. Show the developer everything in one last message, because the hand test page shows only that one:
   - as the first sentence, "Correct each choice below that is wrong, or tell me to build #<number>." When there is no assumption, write "Tell me to build #<number>, or what is wrong with this plan."
   - what the ticket builds, in one or two everyday sentences. Put the picture of each screen that the ticket adds or changes directly under the sentence about that screen, in the form that section 1 of the `decide` skill describes. When a picture belongs to a choice, show it only under that choice.
   - the numbered list of assumptions, with the ones that change the most for the developer first. Give them the same numbers in the working comment. When there are none, say so.
   - a link to the ticket, which holds the full plan and the steps
   - as the last line, the question "Should I build this?". The page then shows a "Build it" button, so the developer types nothing when the plan is right. It also keeps an unanswered question while you work, and hides every other message

   Leave out the files you read, the rules you followed, and the steps. Never use the `AskUserQuestion` tool, because its card covers the text that the developer needs to read.
9. Wait for the developer's reply before building. "Build" confirms the plan. Corrections alone also confirm everything that they do not mention, so apply them as section 3 of the `decide` skill describes, and build without showing the plan again. When the reply asks for another design or for an explanation, give it, and wait again. Only the developer confirms a plan. A coordinator that starts a builder brings the plan to the developer and never confirms it on the developer's behalf.
10. Rename the "Plan" section of the working comment to "Confirmed plan", and add the date of the developer's confirmation.
