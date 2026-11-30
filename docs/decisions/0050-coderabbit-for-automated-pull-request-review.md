# DR-0050: CodeRabbit for Automated Pull Request Review

**Status:** Accepted  
**Date:** 2026-11-29

## Context

Review of every change is the slowest step in delivery. Three strategies reduce the review load, in this order:

1. Write less code. Use existing libraries and tools in place of custom code.
2. Keep pull requests small. Each pull request covers one ticket.
3. Use an automated review tool that is not built in this repository and does not use the developer's Claude Code limits.

The repository is public.

CodeRabbit facts:

- Open-source projects receive CodeRabbit's Team features with no paid subscription.
- Open-source reviews use a separate rate-limit tier. The limit varies with the repository's star count, from 1 to 10 pull request reviews.
- Open-source review limits apply per repository.
- A public repository with fewer than 10 stars must trigger each review by hand. A pull request comment triggers a review of the latest changes.
- CodeRabbit's docs do not state whether a comment from a bot account triggers a command.

Example: a script opens a pull request. The script posts the review comment from the developer's account. CodeRabbit posts review comments on the pull request before the developer reviews it.

## Decision

- CodeRabbit reviews every pull request.
- One script opens each pull request. AI agents open pull requests only through this script.
- The script then posts the review trigger comment from the developer's own GitHub account.
- The developer still reviews and merges each pull request.
- The repository's CodeRabbit settings cut noise. Style comments are skipped, because Prettier and ESLint cover style.

Example: an AI agent finishes a ticket and runs the script. The script opens the pull request and posts the review trigger comment from the developer's account. CodeRabbit reviews the pull request before the developer reviews and merges it.

## Alternatives Considered

GitHub Copilot code review, rejected:

- Copilot code review needs a paid Copilot plan. The Copilot Free plan does not include it.

Cursor Bugbot, rejected:

- Bugbot is included only in Cursor's paid plans.

Qodo Merge, rejected:

- Qodo has no permanent free tier. Open-source projects must apply for free access.

Greptile, rejected:

- Greptile is free only for approved non-commercial projects with an OSI-approved license. The paid hosted version makes Run My Day commercial.

Sourcery, rejected:

- Sourcery is free for public repositories.
- No benchmark data on its review quality was found.

## Rationale

- CodeRabbit is free for public repositories.
- CodeRabbit runs on CodeRabbit's service, so it uses no Claude Code limits.
- A comment from the developer's account is an ordinary pull request comment, as CodeRabbit's docs describe.
- On Martian's Code Review Bench offline results, as reported by Unblocked, CodeRabbit found 59.5% of the known issues.

## Consequences

- Until the repository has 10 stars, every review needs the trigger comment.
- The number of free reviews depends on the repository's star count.
- On the same benchmark, 32.6% of CodeRabbit's comments matched a real issue. Untuned reviews are noisy.

## Assumptions

- A comment posted by the script triggers CodeRabbit the same way as a comment typed in the browser. Not found in official sources as of 2026-11-29.
- The open-source tier includes the settings that cut noise. Not found in official sources as of 2026-11-29.

## Sources

### [Plans | CodeRabbit](https://docs.coderabbit.ai/management/plans)

Retrieved 2026-11-29.

- Open-source projects get Team features for free.

  > Open-source projects receive Team features with no paid subscription required.

- Open-source reviews have a separate rate-limit tier.

  > OSS reviews use a separate rate-limit tier that varies with the project's community and popularity …

- The open-source review limit varies by star count.

  > 1-10 (OSS PR review rate limits vary by repository star count.)

- The limits apply per repository.

  > OSS PR review limits are additionally scoped per repository.

- Repositories under 10 stars trigger reviews by hand.

  > For public repositories with less than 10 stars, CodeRabbit requires reviews to be triggered manually.

### [About GitHub Copilot code review](https://docs.github.com/en/copilot/concepts/agents/code-review)

Retrieved 2026-11-29.

- The Copilot Free plan does not include code review.

  > users on the Copilot Free plan, which does not include Copilot code review …

### [Pricing | Qodo](https://www.qodo.ai/pricing/)

Retrieved 2026-11-29.

- Qodo has no permanent free tier. Open-source projects apply.

  > We don't offer a permanent free tier.
  >
  > Qualified open source projects can apply to the Qodo for Open Source program for free access.

### [Pricing | Greptile](https://www.greptile.com/pricing)

Retrieved 2026-11-29.

- Greptile is free only for qualified non-commercial projects.

  > Greptile is free for qualified non-commercial projects with an OSI-approved license …

### [Pricing | Sourcery](https://www.sourcery.ai/pricing)

Retrieved 2026-11-29.

- Sourcery reviews public repositories for free.

  > Code review for public repos

### [Pricing | Cursor](https://cursor.com/pricing)

Retrieved 2026-11-29.

- Bugbot is in Cursor's paid plans.

  > AI code reviews via Bugbot

### [AI Code Review Benchmark | Unblocked](https://getunblocked.com/benchmarks/code-review/)

Retrieved 2026-11-29.

- CodeRabbit's recall and precision on Martian's offline benchmark, reported by Unblocked, a vendor.

  > recall "59.5%", precision "32.6%"

### [Commands | CodeRabbit](https://docs.coderabbit.ai/guides/commands)

Retrieved 2026-11-29.

- A review comment triggers a review of the changes since the last review.

  > `@coderabbitai review` does only incremental review (what changed since last review). When you want CodeRabbit to review all changes from scratch, use `@coderabbitai full review`.
