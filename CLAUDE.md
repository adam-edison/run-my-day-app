# Repository structure

- `docs/` product vision, domain model, planning status
- `docs/architecture/` principles, non-functional requirements, technology stack
- `docs/decisions/` decision records
- `openspec/` capability specs and changes
- `.agents/skills/` skills, linked from `.claude/skills/`

# Decision records

- A decision record states the decision, the facts that led to it, the alternatives, the reasons, and the consequences. Add only a decision that the user made, with its reasons
- A decision record never explains how the code carries out the decision. Leave out file names, config keys, function names, header names, library calls, and test setup
- Example: "Rate limits count requests per client address, and a client cannot fake its address" belongs in the record. "The server writes the address into the `x-run-my-day-client-address` header" does not

# Implementation reasons

- A test shows what the code must do. Add a test for each non-obvious behavior, so that removing the code fails the test
- The commit message body explains why each change was made. `git blame` leads from a line of code to the reason
- The design file of an OpenSpec change explains how a feature is built
- Never add code comments, and never add a separate file of implementation notes
- Example: the server sets `disableOriginCheck: false` because Better Auth skips the origin check in tests by default. A boundary test fails when another site's sign-up is accepted, and the commit body states the reason
