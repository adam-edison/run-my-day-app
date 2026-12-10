import { CommitCheckError } from './commit-check.error';
import { runOutsideProgram } from './outside-program';
import {
  parseStagedEntries,
  type SecretValueCheck,
  type StagedEntry,
  type StagedFile,
} from './secret-value-check.domain';

export async function listStagedEntries(check: SecretValueCheck): Promise<StagedEntry[]> {
  const diffArgs = ['diff', '--cached', '--raw', '-z', '--no-renames', '--no-abbrev'];
  const output = await runGit(check, [...diffArgs, '--diff-filter=d']);
  const rawDiff = output.toString('utf8');
  return parseStagedEntries(rawDiff);
}

export async function readStagedFile(
  check: SecretValueCheck,
  { path, blobId }: StagedEntry
): Promise<StagedFile> {
  const content = await runGit(check, ['cat-file', 'blob', blobId]);
  const text = content.toString('utf8');
  return { path, text };
}

export async function readStagedText(check: SecretValueCheck, path: string): Promise<string> {
  const listArgs = ['ls-files', '--stage', '-z', '--', path];
  const output = await runGit(check, listArgs);
  const [, blobId] = output.toString('utf8').split(' ');

  if (blobId === undefined) {
    return '';
  }

  const file = await readStagedFile(check, { path, blobId });
  return file.text;
}

async function runGit(check: SecretValueCheck, programArgs: string[]): Promise<Buffer> {
  const { git: program, repositoryFolder: folder } = check;

  try {
    return await runOutsideProgram({ program, programArgs, folder });
  } catch (error) {
    throw buildGitReadError(error, programArgs);
  }
}

function buildGitReadError(error: unknown, [subcommand]: string[]): unknown {
  if (!(error instanceof CommitCheckError)) {
    return error;
  }

  const message = `Cannot read the staged files with git ${subcommand}: ${error.message}`;
  return new CommitCheckError(message);
}
