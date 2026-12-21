---
name: codex
description: Hand research, analysis, or a well-defined ticket to Codex with codex exec to save Claude tokens. Use when the developer asks to offload work to Codex.
---

# Codex

Codex runs with the developer's default model and medium reasoning effort, because high effort costs too much.

## Research and analysis

Run Codex read-only, with web search for research:

```bash
codex exec -c model_reasoning_effort=medium -c tools.web_search=true -s read-only "<question>" < /dev/null
```

- State the question, the sources to use, the word limit, and that each source needs its URL.
- Ask Codex to say plainly when no source covers the case.
- Read its answer, and check any claim that a recommendation depends on.

## Ticket work

Run Codex in its own worktree with the workspace-write sandbox. Never use `danger-full-access`.

```bash
codex exec -c model_reasoning_effort=medium -s workspace-write -C <worktree> "<task>" < /dev/null
```

- Codex writes the code and runs every check and test except the Playwright tests, because macOS blocks Chromium inside its sandbox. It reports each result, and Claude does not rerun those checks.
- Codex does step 4 of the `build-ticket` skill. Claude does the rest of that skill, because the sandbox cannot write to git, and then follows the `verify-ticket` and `open-pull-request` skills.

## Usage limit

When Codex reports that it hit its usage limit, tell the developer in one sentence, and do the work directly. Return to Codex once the developer says the limit has reset.
