---
name: file-issue
description: File a GitHub issue of this repository in the standard format, with a milestone, area labels, and a place in the build order. Use whenever the developer asks to file, open, or create an issue or a ticket, or when another skill files one.
---

# File an issue

When the developer asks for the ticket, such as in a note of a hand test, file it right away without showing a draft. File a ticket that is your own idea only after the developer approves it.

## 1. Draft the issue

Write the title as one plain sentence that says what the change does. Write the body in this form:

```markdown
## Description

What is needed and why, in a few plain sentences.

## Acceptance Criteria

- [ ] One result that someone can check.
```

- Mark each requirement that the developer did not state with `[assumption]`.
- Leave out the implementation plan. The plan-ticket skill adds it when work on the issue starts.
- The repository is public, so leave out secrets and local network addresses.

## 2. Suggest a milestone

Read the open milestones, and choose the one whose description fits the issue:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts milestones list
```

## 3. Suggest the area labels

The `area: ` labels name the parts of the app, and the work outside it, that a ticket changes. The harness builds only one ticket in each area at a time, and plans the next one meanwhile. A missing label lets two tickets change the same files, and a label too many makes a ticket wait. Read the labels and what each one covers:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts labels list --prefix "area: "
```

Compare each label's description with the whole draft, every acceptance criterion included. Choose every area that any part of the issue changes, and at least one. A small part counts too, such as an event that the activity log records, a new setting, or a decision record. The issue's own new tests do not count as a change to `area: tests`.

An issue that changes every screen gets every `area: ` label whose description does not start with "Outside the app". It also gets each "Outside the app" label that it changes.

## 4. Suggest a place in the build order

Tickets are built one milestone after another. The harness moves a ticket of a later milestone into the current one only when nothing else can start. Within a milestone, it prefers the tickets that share the fewest areas with unfinished work. The order of the "Run My Day build order" project decides between equal ones. Read its open tickets in order:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts tickets list
```

Choose the open ticket that the new issue goes after. Put it behind the tickets it depends on, and among the tickets of the same milestone and feature.

## 5. Ask for approval of your own idea

Skip this section when the developer asked for the ticket.

While you work on a ticket, never stop for this approval. Add the title and one sentence about it to the assumptions of that ticket, as the `decide` skill describes. File it after the developer has seen the list and has not refused it.

In any other chat, do this:

Show the developer the title, the body, the milestone, the area labels, and the place, such as "after #123, Add a search field". Give the reason for the place in one sentence. Ask for approval, and wait. After a change from the developer, show the draft again.

## 6. File the issue

1. Write the body to `working-files/issue.md`, and file the issue, with one `--label` for each area. `--after` takes the number of the ticket that it goes after.

   ```bash
   node_modules/.bin/tsx tools/github/run-github.script.ts tickets file --title "<title>" --body-file working-files/issue.md --milestone "<milestone>" --label "area: <name>" --after <number>
   ```

   The command creates the issue, sets it to Todo, and moves it to its place. It creates nothing when the milestone, a label, or the place is unknown. When it says that the issue is filed but a later step failed, do only that step with the `build-order` commands of the `github` skill, and never file the issue again.

2. When the issue needs the work of another open ticket, save the link with `blockers add <number> <blocker>` of the `github` skill. The harness starts the issue only after that ticket is closed.
3. Tell the developer the number, the title, and the address of the issue in one sentence. Ask nothing about it.
