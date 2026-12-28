---
name: ask
description: Check the domain model, the designs, and the developer's earlier answers before asking the developer anything about a ticket. Use before every question, answer, or behavior change on a ticket, in planning, during the build, and after a failed hand test.
---

# Ask

1. List every entity the current work touches, including the entity that contains it, such as the task that holds a step. Read the `docs/domain-model` file for each one in full, to its last line. When output is cut off, read the rest before continuing. Skip a file only when its full, current text is still in your context.
   Also read these now, even when you read them earlier in the session:
   - the answers in the ticket's working comment, and in any older comments
   - the matching design in `docs/design/phone`, on `main` and on the ticket's branch
2. When a rule, a design, or an answer settles the question, quote it and follow it. Do not ask the developer.
   - The developer's newest statement replaces an older rule, design, or answer. When the two conflict, quote the old rule, say that it changes, and follow the statement.
3. Decide each small edge case that those files leave open yourself. Take the option that you would recommend, and do not ask about it. Save it as in step 4, but end it with `[assumption]` and the date in place of the developer.
   - Before the plan is confirmed, list the choice in the plan. The developer's confirmation of the plan also confirms it.
   - After that, name the choice in your next report.
   - Ask the developer only when the choice changes how they use the app, or is hard to undo, such as a change to saved data. Ask one decision at a time, and name the domain files you read in full. Ask in the chat as normal text, never with the `AskUserQuestion` tool, because its card covers the text that the developer needs to read.
4. Save each answer right away, before the next question, in the "Answers" section of the ticket's working comment, as the `next-ticket` skill describes. Write it as one bullet. Start with the decision as a short question in bold. Then give the chosen option in one or two sentences, with only the context needed to understand it. End with the developer and the date. Leave out the full question, the options that were not chosen, and the research.
   - When the developer approves work, such as a design, commit it and push it to the ticket's branch right away.

   ```markdown
   - **Should the harness commands be package scripts?** No. Package scripts are only for things the developer runs regularly. The harness uses plain TypeScript scripts, and skills run them. (Developer, 2026-12-21)
   ```
5. When an answer or a choice of your own sets or changes a rule during planning, write the new rule in the plan, and the `build-ticket` skill puts it into `docs/domain-model`. After planning, correct `docs/domain-model` on the ticket's branch before changing the code.
