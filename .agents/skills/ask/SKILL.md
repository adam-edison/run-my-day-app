---
name: ask
description: Check the domain model, the designs, and the developer's earlier answers before asking the developer anything about a ticket. Use before every question, answer, or behavior change on a ticket, in planning, during the build, and after a failed hand test.
---

# Ask

1. List every entity the current work touches, including the entity that contains it, such as the task that holds a step. Read the `docs/domain-model` file for each one in full, to its last line. When output is cut off, read the rest before continuing. Skip a file only when its full, current text is still in your context.
   Also read these now, even when you read them earlier in the session:
   - the answers recorded in the ticket's comments
   - the matching files in `docs/design/screens`, on `main` and on the ticket's branch
2. When a rule, a design, or an answer settles the question, quote it and follow it. Do not ask the developer.
   - The developer's newest statement replaces an older rule, design, or answer. When the two conflict, quote the old rule, say that it changes, and follow the statement.
3. Ask the developer only what those files leave open. Ask one decision at a time, and name the domain files you read in full.
4. Save the answer. During planning, it goes into the "Confirmed plan" comment. After that, comment on the ticket with the question and the answer. The repository is public, so leave out secrets and local network addresses.
5. When the answer sets or changes a rule during planning, write the new rule in the plan, and the `build-ticket` skill puts it into `docs/domain-model`. After planning, correct `docs/domain-model` on the ticket's branch before changing the code.
