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
3. Ask the developer only what those files leave open. Ask one decision at a time. Ask in the chat as normal text, never with the `AskUserQuestion` tool, because its card covers the text that the developer needs to read. The hand test page also shows your last message, with a text box for the answer, and the pictures that you send with `SendUserFile`. So put the whole question in your last message.
   Write the question so that the developer understands it in one quick reading:
   - Give one everyday scenario in one or two short sentences, with names and times, which you can make up. Then ask the question, and say what you recommend. Stay under 50 words, not counting options.
   - Choose a scenario that would really happen to the developer in a normal day.
   - Ask a yes-or-no question in its most natural wording, and recommend yes or no. When it is not obvious what the other answer does, say so in one short sentence. Give lettered options only when a yes or a no cannot answer it, with one short line for each option.
   - When a decision has a second part, ask about it in the next question.
   - Leave out everything else: the files you read, the rules you compared, the sources you found or did not find, your reasons, other tickets, and what you saved. Give one of these only when the developer asks for it.
   - When the developer says that a question is unclear, use a simpler scenario and fewer words. Never answer with a longer explanation.

   ```markdown
   You skip "Vitamins" at 07:15. The Morning block finishes its list at 07:18, but its event lasts until 08:00.

   Should "Vitamins" stay skipped until 08:00? I recommend yes.
   ```

4. Save each answer right away, before the next question, in the "Answers" section of the ticket's working comment, as the `next-ticket` skill describes. Write it as one bullet. Start with the decision as a short question in bold. Then give the chosen option in one or two sentences, with only the context needed to understand it. End with the developer and the date. Leave out the full question, the options that were not chosen, and the research.
   - When the developer approves work, such as a design, commit it and push it to the ticket's branch right away.

   ```markdown
   - **Should the harness commands be package scripts?** No. Package scripts are only for things the developer runs regularly. The harness uses plain TypeScript scripts, and skills run them. (Developer, 2026-12-21)
   ```
5. When the answer sets or changes a rule during planning, write the new rule in the plan, and the `build-ticket` skill puts it into `docs/domain-model`. After planning, correct `docs/domain-model` on the ticket's branch before changing the code.
