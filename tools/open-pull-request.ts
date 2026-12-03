const REVIEW_COMMENT = '@coderabbitai review';

export type RunGitHub = (commandArgs: string[]) => string;

export function openPullRequest(runGitHub: RunGitHub, pullRequestArgs: string[]): string {
  const createOutput = runGitHub(['pr', 'create', ...pullRequestArgs]);
  const pullRequestUrl = createOutput.trim();
  runGitHub(['pr', 'comment', pullRequestUrl, '--body', REVIEW_COMMENT]);
  return pullRequestUrl;
}
