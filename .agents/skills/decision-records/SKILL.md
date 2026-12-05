---
name: decision-records
description: Write or revise this repository's decision records in docs/decisions/. Use before creating or changing any file in docs/decisions/, when the user makes a product, security, or architecture decision, or when a change contradicts an existing decision record.
---

# Decision records

A decision record explains a decision that the user made, and the reasons for the decision. Readers use the records to understand why the repository is in its current state. Each record states the current decision. A record does not keep a history of earlier versions of the decision.

## Step 1: Check that the decision belongs in a record

A decision belongs in a record when the decision is about what the product does, who the product protects, or how the system is structured, and the user made the decision.

Example: "A server that the internet can reach gets every protection, and a server that only the owner's devices can reach gets looser limits" belongs in a record.

A decision does not belong in a record when the decision is about how the code carries out another decision. Put that detail in the OpenSpec design, the ticket, or the commit body.

Example: "Settings that must be chosen on purpose have no default value in the code" does not belong in a record. "The server writes the address into the `x-run-my-day-client-address` header" does not belong in a record either.

When unsure whether a decision belongs in a record, ask the user.

## Step 2: Find the records that the decision touches

Search the records for the topic of the decision:

```bash
rg -n -i "<topic words>" docs/decisions
```

When a record already covers the topic, revise that record in Step 3. Write a new record only for a topic that no record covers.

## Step 3: Write or revise the record

To write a new record, copy `docs/decisions/TEMPLATE.md` to the next free number, and set the date to today. Set the status to Accepted. When the decision needs a spike, set the status to Proposed instead. A Proposed record becomes Accepted after its spike passes, as `docs/spikes/README.md` states.

To revise a record:

- Rewrite the Decision section to state the current decision.
- Add the facts that led to the change to the Context section.
- Add the earlier decision to the Alternatives Considered section as rejected, with the reasons for the change.
- Update the Rationale, Consequences, Assumptions, and Sources sections to match the current decision.
- Add a `**Revised:** YYYY-MM-DD` line with today's date under the date line.
- When the title no longer fits, change the title and the file name. Update every reference to the record in `docs/`, `openspec/`, and the tickets.
- Never write a new record that replaces an existing record, and never mark a record as superseded.

Every record follows these rules:

- The record states the decision, the facts that led to the decision, the alternatives, the reasons, and the consequences.
- The record never explains how the code carries out the decision. Leave out file names, config keys, function names, header names, library calls, and test setup.
- The record states the content only. The record does not narrate how the decision was made.
- Each statement that no official source confirms goes in the Assumptions section.
- Each source has its retrieval date and a quote that supports the fact.

## Step 4: Get the user's approval

Show the user the new or revised record before writing the file. Write the file after the user approves the record. Commit each record separately, with the reason for the decision or the change in the commit message body.
