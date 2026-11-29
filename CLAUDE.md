# Repository structure

- `docs/` product vision, domain model, planning status
- `docs/architecture/` principles, non-functional requirements, technology stack
- `docs/decisions/` decision records
- `openspec/` capability specs and changes
- `.agents/skills/` skills, linked from `.claude/skills/`

# Writing to the user

- Never write to the user in shorthand. Write each rule as a full sentence that says what happens, to what, and when.
- Never make up shorthand of your own, such as "rules name statuses directly". Use only terms defined in `docs/glossary.md` or plain English.
