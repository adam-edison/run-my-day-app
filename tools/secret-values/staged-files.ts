import { CommitCheckError } from './commit-check.error';
import { runOutsideProgram } from './outside-program';
import {
  type SecretValueCheck,
  type StagedEntry,
  type StagedFile,
} from './secret-value-check.domain';

const RAW_DIFF_ENTRY_PATTERN = /:\d+ (\d+) [0-9a-f]+ ([0-9a-f]+) [A-Z]\0([^\0]+)\0/g;
const SUBMODULE_MODE = '160000';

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

function parseStagedEntries(rawDiff: string): StagedEntry[] {
  const matches = [...rawDiff.matchAll(RAW_DIFF_ENTRY_PATTERN)];
  const fileMatches = matches.filter(([, mode]) => mode !== SUBMODULE_MODE);
  return fileMatches.map(([, , blobId = '', path = '']) => ({ path, blobId }));
}
