import { CommitCheckError } from './commit-check.error';
import { readDopplerSettings } from './doppler-settings';
import {
  findValueProblems,
  findValueProblemsIgnoringCase,
  formatDotenvProblem,
  isBlockedDotenvPath,
  isBlockedValue,
  parseSafeValues,
  type EntryScan,
  type SecretValueCheck,
} from './secret-value-check.domain';
import { readSensitiveNames } from './sensitive-settings';
import { listStagedEntries, readStagedFile, readStagedText } from './staged-files';

const SAFE_VALUES_PATH = '.safe-commit-values';

const SAFE_VALUE_REMEDY =
  `Remove each value from the staged files. ` +
  `Add a value to ${SAFE_VALUES_PATH} only when the value is not secret.`;

export async function findCommitProblems(check: SecretValueCheck): Promise<string[]> {
  try {
    return await scanStagedChanges(check);
  } catch (error) {
    return readCheckErrorMessages(error);
  }
}

function readCheckErrorMessages(error: unknown): string[] {
  if (!(error instanceof CommitCheckError)) {
    throw error;
  }

  return [error.message];
}

async function scanStagedChanges(check: SecretValueCheck): Promise<string[]> {
  const entries = await listStagedEntries(check);
  const paths = entries.map(entry => entry.path);
  const dotenvPaths = paths.filter(isBlockedDotenvPath);

  if (dotenvPaths.length > 0) {
    return dotenvPaths.map(formatDotenvProblem);
  }

  const settings = await readDopplerSettings(check);
  const scan = { check, entries, settings };
  const safeListProblems = await scanSafeList(scan);
  const entryProblems = await scanEntries(scan);
  return addRemedy([...safeListProblems, ...entryProblems]);
}

async function scanSafeList({ check, entries, settings }: EntryScan): Promise<string[]> {
  const safeListEntry = entries.find(entry => entry.path === SAFE_VALUES_PATH);

  if (safeListEntry === undefined) {
    return [];
  }

  const sensitiveNames = await readSensitiveNames(check, settings);
  const noSafeValues = new Set<string>();
  const sensitiveSettings = settings.filter(
    ({ name, value }) => sensitiveNames.has(name) && isBlockedValue(value, noSafeValues)
  );
  const safeList = await readStagedFile(check, safeListEntry);
  return findValueProblemsIgnoringCase(safeList, sensitiveSettings);
}

async function scanEntries({ check, entries, settings }: EntryScan): Promise<string[]> {
  const safeValuesText = await readStagedText(check, SAFE_VALUES_PATH);
  const safeValues = parseSafeValues(safeValuesText);
  const blockedSettings = settings.filter(setting => isBlockedValue(setting.value, safeValues));
  const problems: string[] = [];

  for (const entry of entries) {
    const file = await readStagedFile(check, entry);
    problems.push(...findValueProblems(file, blockedSettings));
  }

  return problems;
}

function addRemedy(problems: string[]): string[] {
  if (problems.length === 0) {
    return problems;
  }

  const uniqueProblems = new Set(problems);
  return [...uniqueProblems, SAFE_VALUE_REMEDY];
}
