import { findWritingProblem } from '../plain-language/plain-language-check';
import { runCommand } from './commands/run-command';
import { openGitHub } from './github-access';
import { GitHubError } from './github.error';

const [, , ...commandArgs] = process.argv;

try {
  const output = await runCommand(openGitHub(), commandArgs, text =>
    findWritingProblem('GitHub text', text)
  );
  process.stdout.write(output === '' ? 'Nothing found\n' : `${output}\n`);
} catch (error) {
  if (!(error instanceof GitHubError)) {
    throw error;
  }

  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
