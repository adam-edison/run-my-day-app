---
name: decision-records
description: Write or revise this repository's technology and architecture decision records in docs/decisions/. Use only when the developer specifically asks for a decision record or a change to one. Never propose one, not even when the developer chooses a technology or an architecture.
---

# Decision records

A decision record answers one question: why did the user choose this technology or this architecture over the other options? Each record states the current choice. A record does not keep a history of earlier versions of the choice.

Records cover technology and architecture choices only. A choice about the way of working, such as branches, reviews, or tickets, does not get a record.

The records follow the MADR template: a problem stated as a question, the options that were considered, the chosen option with the deciding reason, and the good and bad points of each option.

## Step 1: Check that the choice belongs in a record

A choice belongs in a record when the user chose one option over others, and a reader could ask "why this option?" The choice affects the structure, the qualities, the dependencies, the interfaces, or the way the system is built.

Example: "A scheduled `pg_dump` backs up the database, not continuous archiving and not a copy of the Docker volume" belongs in a record.

A fact does not belong in a record when a reader can learn the fact from the code, the config, the domain model, or a guide. Put each fact in one place:

| Fact | Place |
| --- | --- |
| What the built system does | The code and its tests |
| What a feature does | The feature file in `docs/domain-model/` |
| A required quality, such as how often a backup runs or how fast a notice arrives | `docs/architecture/non-functional-requirements.md` |
| Steps that a person follows, such as a restore | The guide in `docs/` or the README |
| How the code carries out a choice | The code, the tests, and the commit body |

Example: "Keep the last 24 hourly dumps" does not belong in a record. The retention is a required quality. "The server writes the address into the `x-run-my-day-client-address` header" does not belong in a record either. The code shows it.

When unsure whether a choice belongs in a record, ask the user.

## Step 2: Find the records that the choice touches

Search the records for the topic of the choice:

```bash
rg -n -i "<topic words>" docs/decisions
```

When a record already answers the question, revise that record in Step 3. Write a new record only for a question that no record answers. Each record answers one question.

## Step 3: Write or revise the record

To write a new record, copy `docs/decisions/TEMPLATE.md` to the next free number, and set the date to today. Set the status to Accepted. When the choice needs a spike, set the status to Proposed instead. A Proposed record becomes Accepted after its spike passes, as `docs/spikes/README.md` states.

To revise a record:

- Rewrite the Decision Outcome section to state the current choice.
- Add the facts that led to the change to the Context and Problem Statement section.
- Keep the earlier choice in the Considered Options section. Its bad points state the reasons for the change.
- Update the Consequences, Assumptions, and Sources sections to match the current choice.
- Add a `**Revised:** YYYY-MM-DD` line with today's date under the date line.
- When the title no longer fits, change the title and the file name. Update every reference to the record in `docs/` and the tickets.
- Never write a new record that replaces an existing record, and never mark a record as superseded.

Every record follows these rules:

- The Context and Problem Statement section has two or three sentences and ends with the question that the decision answers.
- The Decision Outcome section starts with `Chosen option: "<option name>", because <the deciding reason>.`
- The record states the facts that the choice needs and no other facts. Leave out file names, config keys, function names, header names, library calls, counts, time limits, and test setup.
- The record fits on one page.
- The record states the content only. The record does not narrate how the choice was made.
- Each statement that no official source confirms goes in the Assumptions section.
- Each source has its retrieval date and a quote that supports the fact.

## Step 4: Get the user's approval

Show the user the new or revised record before writing the file. Write the file after the user approves the record. Commit each record separately, with the reason for the choice or the change in the commit message body.
