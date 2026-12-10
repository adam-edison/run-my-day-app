# DR-0091: A GitHub App Opens the Release Pull Request

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

release-please opens and updates the release pull request (DR-0031). Which identity opens the release pull request?

## Considered Options

- A GitHub App that the developer owns
- GitHub's built-in workflow token
- A personal access token

## Decision Outcome

Chosen option: "A GitHub App that the developer owns", because the checks on the release pull request then start without a click, and the developer can approve the pull request.

### Consequences

- Good, because each token that the GitHub App makes expires after a short time.
- Bad, because the GitHub App's private key must be kept secret. Anyone with the key can make new tokens.

## Pros and Cons of the Options

### A GitHub App that the developer owns

- Good, because a pull request opened with a GitHub App token starts its workflow runs without approval.

### GitHub's built-in workflow token

- Good, because GitHub creates the token for each workflow job, and the token expires when the job finishes, so no secret is stored.
- Bad, because the developer must approve the workflow runs on the release pull request before the checks start.

### A personal access token

- Good, because a pull request opened with a personal access token starts its workflow runs without approval.
- Bad, because the release pull request would come from the developer's account, and the developer cannot approve their own pull request.
- Bad, because the stored token works until its end date, and a token can have no end date.

## Assumptions

None.

## Sources

### [GITHUB_TOKEN (GitHub)](https://docs.github.com/en/actions/concepts/security/github_token)

Retrieved 2026-12-02. The token creation and expiry quotes were retrieved 2026-12-06.

- GitHub creates the built-in token for each workflow job.

  > At the start of each workflow job, GitHub automatically creates a unique `GITHUB_TOKEN` secret to use in your workflow.

- The built-in token expires when the job finishes.

  > The `GITHUB_TOKEN` expires when the job finishes or after its effective maximum lifetime.

- Checks on a pull request opened with the built-in token wait for approval.

  > when a workflow using `GITHUB_TOKEN` creates or updates a pull request, the resulting `pull_request` event creates workflow runs in an **approval-required** state.

- A GitHub App token or a personal access token avoids the wait.

  > If you need workflow runs from workflow-created pull requests to execute without requiring approval, use a GitHub App installation access token or a personal access token instead of `GITHUB_TOKEN` when creating or updating the pull request.

### [Generating an installation access token for a GitHub App (GitHub)](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)

Retrieved 2026-12-02.

- A GitHub App's token expires after a short time.

  > The installation access token will expire after 1 hour.

### [Managing your personal access tokens (GitHub)](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)

Retrieved 2026-12-02.

- A personal access token can have no end date.

  > Infinite lifetimes are allowed but may be blocked by a maximum lifetime policy set by your organization or enterprise owner.

### [Approving a pull request with required reviews (GitHub)](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)

Retrieved 2026-12-02.

- An author cannot approve their own pull request.

  > Pull request authors cannot approve their own pull requests.
