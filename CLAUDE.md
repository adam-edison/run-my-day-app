# Repository structure

- `docs/domain-model/` is the product specification
- `docs/decisions/` has the technology and architecture decision records
- Write, change, or propose a decision record only when the developer asks for one. Otherwise, the code, its tests, and the commit bodies hold the reasons.
- `.agents/skills/` has the skills, linked from `.claude/skills/`

# Tickets

- Never ask the developer a question while working on a ticket. Settle it yourself, and list it as an assumption that the developer corrects when they see the plan and the design. The `decide` skill describes how

# Testing

- Each worked example in `docs/domain-model/` becomes a unit test of a pure engine in `packages/core`
- Each adapter gets boundary tests
- A ticket never adds an end-to-end test unless the developer agrees first, even when its text asks for one. The whole app keeps fewer than 20.
- Never give the developer a localhost address. Share every app and page that they open through Tailscale, so that it opens on each of their devices

# Code

- Never add code comments
- Each commit body explains why the change was made
- Once the reference feature exists, build each new feature the same way

# Messages

Check each message before you send it, so that the developer reads it only once:

1. Write the draft to a file in `/tmp`. Write nothing of it in the chat.
2. Run `node tools/plain-language/run-message-check.script.ts <file>`.
3. Correct what it finds, and run it again, until it tells you to send the text.

# Writing

Your job is to make the developer's job easy. Do every piece of work that you can do yourself, so that they read, search, compare, and type as little as possible.

Follow ISO 24495-1:2023, plain language, in everything you write: messages, tickets, comments, pull requests, commit messages, documentation, and the text in the app. A check sends back each commit message and GitHub text that breaks these rules.

- The developer understands each sentence in one reading, without opening a file or a ticket
- Say in the first sentence of a message what the developer must do or decide now. When they must do nothing, open with the result, or say that they can wait. When the developer asked you something, answer each question first, and then say it. A title, a commit message, and a document open with what changed or with the result
- Put everything that the developer needs at the place where they need it, such as each picture right next to the choice that it shows. Never tell them to look for something, never list in words what a picture shows, and ask for each thing only once. Only the question in the last line may repeat the first sentence
- Ask for at most one thing in each message, and ask for the next one after the reply. Tell the whole situation in that message, and show a picture of it
- Give only the facts that the developer needs for it. Put a question at the end, never in the middle of a report
- Describe the app by what you do and what you then see. Write "When you press a routine, you see its tasks", not "The run of a routine opens to its tasks" or "Pressing a routine shows its tasks"
- Describe a situation step by step before you ask about it or say what happens in it. Never pack it into one sentence with "when", "but", and "that"
- Leave out what the documentation says or does not say, and how you did your work, unless the developer must act on it
- Give one fact per sentence, in short and common words
- Use the names that the app shows. Explain every other name, or leave it out
