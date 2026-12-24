export interface LocalBranch {
  hasOpenPullRequest: boolean;
  isTicketOpen: boolean;
  isTicketClosed: boolean;
  isUsedHere: boolean;
  hasUncommittedFiles: boolean;
  isOnGitHub: boolean;
}

export interface GitHubBranch {
  hasOpenPullRequest: boolean;
  isTicketClosed: boolean;
  isInMain: boolean;
}

export function findReasonToKeep(branch: LocalBranch): string | undefined {
  const reasons = [
    { applies: branch.hasOpenPullRequest, reason: 'it has an open pull request' },
    { applies: branch.isTicketOpen, reason: 'its ticket is open' },
    { applies: !branch.isTicketClosed, reason: 'GitHub has no closed ticket for it' },
    { applies: branch.isUsedHere, reason: 'this session works in its folder' },
    { applies: branch.hasUncommittedFiles, reason: 'its folder has uncommitted files' },
    { applies: !branch.isOnGitHub, reason: 'it has commits that are not on GitHub' },
  ];
  return reasons.find(({ applies }) => applies)?.reason;
}

export function chooseGitHubBranchStep(branch: GitHubBranch): 'delete' | 'report' | 'keep' {
  if (branch.hasOpenPullRequest || !branch.isTicketClosed) {
    return 'keep';
  }

  return branch.isInMain ? 'delete' : 'report';
}
