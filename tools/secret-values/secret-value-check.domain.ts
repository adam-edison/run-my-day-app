import { posix } from 'node:path';

const COMMITTED_DOTENV_PATHS = ['.env.example', '.env.schema'];
const DOTENV_NAME = '.env';
const SHORTEST_BLOCKED_VALUE_LENGTH = 3;
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;
const RAW_DIFF_ENTRY_PATTERN = /:\d+ (\d+) [0-9a-f]+ ([0-9a-f]+) [A-Z]\0([^\0]+)\0/g;
const SUBMODULE_MODE = '160000';

export interface OutsideProgram {
  path: string;
  timeoutMilliseconds: number;
}

export interface SecretValueCheck {
  repositoryFolder: string;
  git: OutsideProgram;
  doppler: OutsideProgram;
  varlock: OutsideProgram;
}

export interface DopplerSetting {
  config: string;
  name: string;
  value: string;
}

export interface StagedEntry {
  path: string;
  blobId: string;
}

export interface StagedFile {
  path: string;
  text: string;
}

export interface ProgramRun {
  program: OutsideProgram;
  programArgs: string[];
  folder: string;
  environment?: NodeJS.ProcessEnv;
}

export interface EntryScan {
  check: SecretValueCheck;
  entries: StagedEntry[];
  settings: DopplerSetting[];
}

export interface SerializedSetting {
  isSensitive: boolean;
}

interface SettingMatch {
  file: StagedFile;
  setting: DopplerSetting;
}

export function parseStagedEntries(rawDiff: string): StagedEntry[] {
  const matches = [...rawDiff.matchAll(RAW_DIFF_ENTRY_PATTERN)];
  const fileMatches = matches.filter(([, mode]) => mode !== SUBMODULE_MODE);
  return fileMatches.map(([, , blobId = '', path = '']) => ({ path, blobId }));
}

export function isBlockedDotenvPath(path: string): boolean {
  if (COMMITTED_DOTENV_PATHS.includes(path)) {
    return false;
  }

  const fileName = posix.basename(path);
  const isVariant = fileName.startsWith(`${DOTENV_NAME}.`);
  return fileName === DOTENV_NAME || isVariant;
}

export function formatDotenvProblem(path: string): string {
  const command = `git --literal-pathspecs restore --staged -- ${quoteForShell(path)}`;
  return `${path}: a dotenv file must not be committed. Run: ${command}`;
}

export function parseSafeValues(safeValuesText: string): Set<string> {
  const lines = safeValuesText.split('\n');
  const trimmedLines = lines.map(line => line.trim());
  const valueLines = trimmedLines.filter(isSafeValueLine);
  const lowerCaseValues = valueLines.map(line => line.toLowerCase());
  return new Set(lowerCaseValues);
}

export function isBlockedValue(value: string, safeValues: Set<string>): boolean {
  if (value.length < SHORTEST_BLOCKED_VALUE_LENGTH) {
    return false;
  }

  const lowerCaseValue = value.toLowerCase();
  const isSafe = safeValues.has(lowerCaseValue);
  const isNumber = NUMBER_PATTERN.test(value);
  return !isSafe && !isNumber;
}

export function findValueProblems(file: StagedFile, settings: DopplerSetting[]): string[] {
  return settings.flatMap(setting => formatSettingProblems({ file, setting }));
}

export function findValueProblemsIgnoringCase(
  { path, text }: StagedFile,
  settings: DopplerSetting[]
): string[] {
  const lowerCaseFile = { path, text: text.toLowerCase() };
  const lowerCaseSettings = settings.map(setting => ({
    ...setting,
    value: setting.value.toLowerCase(),
  }));
  return findValueProblems(lowerCaseFile, lowerCaseSettings);
}

function quoteForShell(text: string): string {
  const escapedText = text.replaceAll("'", "'\\''");
  return `'${escapedText}'`;
}

function isSafeValueLine(line: string): boolean {
  const isHeading = line.startsWith('#');
  return line !== '' && !isHeading;
}

function formatSettingProblems({ file, setting }: SettingMatch): string[] {
  const lineNumbers = findLineNumbers(file.text, setting.value);
  const source = `${setting.name} from the ${setting.config} Doppler config`;
  return lineNumbers.map(line => `${file.path}:${line}: contains the value of ${source}`);
}

function findLineNumbers(text: string, value: string): number[] {
  const textsBetweenValues = text.split(value);
  const textsBeforeValues = textsBetweenValues.slice(0, -1);
  const newlinesInValue = countNewlines(value);
  let nextLineNumber = 1;
  const lineNumbers = textsBeforeValues.map(textBefore => {
    const lineNumber = nextLineNumber + countNewlines(textBefore);
    nextLineNumber = lineNumber + newlinesInValue;
    return lineNumber;
  });
  const uniqueLineNumbers = new Set(lineNumbers);
  return [...uniqueLineNumbers];
}

function countNewlines(text: string): number {
  const lines = text.split('\n');
  return lines.length - 1;
}
