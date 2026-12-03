# DR-0047: Betterleaks and GitHub Secret Scanning

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The repository is public. Secrets must stay outside the repository.

Betterleaks:

- Betterleaks is a maintained, MIT-licensed secret scanner.
- It is made by the people who made Gitleaks, including the original author.
- It scans files and git history.
- The latest stable release is v1.10.1.
- Version 2 is in release candidates.

GitHub secret scanning runs for free on public repositories and scans the whole git history. Push protection for the user account is on by default. It blocks pushes of secrets to public repositories.

Example: a Google OAuth client secret is pasted into a test file by mistake. Betterleaks finds it on the machine. If it is missed there, GitHub push protection blocks the push.

## Decision

- Betterleaks scans for secrets, pinned to v1.10.1 until v2 is stable.
- Betterleaks scans the staged files before each commit.
- Betterleaks scans the Git history before each push, because a pull request check runs after the push is public.
- Betterleaks runs again on each pull request as a required check.
- GitHub secret scanning is turned on for the repository.
- GitHub push protection is turned on for the repository.

Example: a developer stages a file that contains a Google OAuth client secret. Betterleaks finds the secret before the commit. If the secret reaches a pull request, the required Betterleaks check fails.

## Alternatives Considered

Gitleaks, rejected:

- Gitleaks receives only security patches.
- The Gitleaks author has stopped adding features to Gitleaks and moved to Betterleaks.

GitHub secret scanning and push protection alone, rejected:

- Push protection checks a push on GitHub, after the commit leaves the machine.

Secret scanning through GitHub's remote MCP server for AI agents, rejected:

- Betterleaks already scans staged files before each commit, for agents and for the developer.

## Rationale

- Betterleaks is under active development by the Gitleaks authors.
- Betterleaks can run on the machine before a push, which stops a secret before it reaches the public repository.
- GitHub secret scanning is free for public repositories.

## Consequences

- Version 2 of Betterleaks may change commands or config.
- The Betterleaks README does not document git hook setup.
- The Betterleaks README does not document a GitHub Action.

## Assumptions

- Pinning Betterleaks to v1.10.1 protects the project from breaking changes in v2. Not found in official sources as of 2026-11-28.
- Running both Betterleaks and GitHub secret scanning catches more secrets than either alone. Not found in official sources as of 2026-11-28.

## Sources

### [betterleaks | GitHub](https://github.com/betterleaks/betterleaks)

Retrieved 2026-11-27.

- Betterleaks is a secret scanner.

  > a configurable, fast, and thorough secrets scanner.

- It is made by the Gitleaks authors.

  > is maintained by the folks who made Gitleaks, including the original author.

### [GitHub API: betterleaks repository and releases](https://api.github.com/repos/betterleaks/betterleaks/releases)

Retrieved 2026-11-27.

- The repository is MIT licensed, active, and not archived.

  > {"archived":false,"description":"Find leaked secrets everywhere.","license":"MIT","pushed_at":"2026-11-27T21:06:17Z","stargazers_count":3136}

- The latest stable release is v1.10.1.

  > {"published_at":"2026-11-12T16:40:13Z","tag_name":"v1.10.1"}

- Version 2 is in release candidates.

  > {"name":"v2.0.0-rc.16","published_at":"2026-11-27T19:57:19Z","tag_name":"v2.0.0-rc.16"}

### [gitleaks | GitHub](https://github.com/gitleaks/gitleaks)

Retrieved 2026-11-27.

- Gitleaks gets no new features and only security patches.

  > Gitleaks is feature complete. I'm not merging new features into Gitleaks.
  >
  > Future releases will be security patches only.

- Its author moved to Betterleaks.

  > shifting my focus to Betterleaks …

### [About secret scanning | GitHub Docs](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning)

Retrieved 2026-11-27.

- Secret scanning is free on public repositories.

  > Public repositories: Secret scanning runs automatically for free.

- It scans the whole git history.

  > scans your entire Git history on all branches of your repository for hardcoded credentials.

### [About push protection | GitHub Docs](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection)

Retrieved 2026-11-27.

- Push protection for the user account is on by default.

  > Is enabled by default
  >
  > Stops you from pushing secrets to public repositories on GitHub.

### [Scanning for secrets with the GitHub MCP Server | GitHub Docs](https://docs.github.com/en/code-security/how-tos/use-ghas-with-ai-coding-agents/scan-for-secrets-with-github-mcp-server)

Retrieved 2026-11-28.

- GitHub secret scanning can check code from an AI coding agent before the code reaches the repository.

  > Detect exposed secrets in real time from your AI coding agent, before they ever reach your repository.

- This check is available for public repositories.

  > Secret scanning via MCP is available to public repositories …

- The check runs only through GitHub's remote MCP server.

  > The secret scanning tools are only available via the GitHub remote MCP server.
