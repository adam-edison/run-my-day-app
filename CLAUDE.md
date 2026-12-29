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
