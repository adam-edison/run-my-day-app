import { readFile } from 'node:fs/promises';
import { text as readAll } from 'node:stream/consumers';
import type { ParseArgsOptionsConfig } from 'node:util';

import type { GitHub } from '../github-client';
import { GitHubError } from '../github.error';

const STANDARD_INPUT = '-';
export const TEXT_OPTION = { type: 'string' } as const;
export const LIST_OPTION = { type: 'string', multiple: true } as const;
export const FLAG_OPTION = { type: 'boolean' } as const;
export const BODY_OPTION = { 'body-file': TEXT_OPTION };

export type CheckText = (text: string) => Promise<string | undefined>;

export interface CommandInput {
  values: Record<string, string | boolean | (string | boolean)[] | undefined>;
  words: string[];
  checkText: CheckText;
}

export interface CommandResult {
  lines: string[];
  data: unknown;
}

export interface Command {
  name: string;
  usage: string;
  summary: string;
  options?: ParseArgsOptionsConfig;
  run: (github: GitHub, input: CommandInput) => Promise<CommandResult>;
}

export function readNumber({ words }: CommandInput, index: number, subject: string): number {
  return toNumber(words[index], subject);
}

export function readNumbers({ words }: CommandInput, subject: string): number[] {
  return words.length === 0
    ? [toNumber(undefined, subject)]
    : words.map(word => toNumber(word, subject));
}

export function readWord(
  { words }: Pick<CommandInput, 'words'>,
  index: number,
  subject: string
): string {
  const word = words[index];

  if (word === undefined || word.trim() === '') {
    throw new GitHubError(`Give ${subject}`);
  }

  return word;
}

export function readOption({ values }: CommandInput, name: string): string | undefined {
  const value = values[name];
  return typeof value === 'string' ? value : undefined;
}

export function requireOption(input: CommandInput, name: string): string {
  const value = readOption(input, name);

  if (value === undefined || value.trim() === '') {
    throw new GitHubError(`Give --${name}`);
  }

  return value;
}

export function readNumberOption(input: CommandInput, name: string): number | undefined {
  const value = readOption(input, name);
  return value === undefined ? undefined : toNumber(value, `--${name} as a number`);
}

export function readChoice<Choice extends string>(
  input: CommandInput,
  name: string,
  choices: readonly [Choice, ...Choice[]]
): Choice {
  const value = readOption(input, name) ?? choices[0];
  const choice = choices.find(listed => listed === value);

  if (choice === undefined) {
    throw new GitHubError(`--${name} takes one of these: ${choices.join(', ')}`);
  }

  return choice;
}

export function readList({ values }: CommandInput, name: string): string[] {
  const value = values[name];
  return Array.isArray(value) ? value.map(String) : [];
}

export function hasFlag({ values }: CommandInput, name: string): boolean {
  return values[name] === true;
}

export async function readBody(input: CommandInput): Promise<string | undefined> {
  const path = readOption(input, 'body-file');
  const body = path === undefined ? undefined : (await readBodyFile(path)).trim();

  if (body === '') {
    throw new GitHubError('The text is empty');
  }

  const texts = [readOption(input, 'title'), body].filter(text => text !== undefined);
  const problem = await input.checkText(texts.join('\n\n'));

  if (problem !== undefined) {
    throw new GitHubError(problem);
  }

  return body;
}

export async function requireBody(input: CommandInput): Promise<string> {
  const body = await readBody(input);

  if (body === undefined) {
    throw new GitHubError('Give the text with --body-file <file>, or --body-file - for the input');
  }

  return body;
}

export function printLine(line: string, data: unknown): CommandResult {
  return { lines: [line], data };
}

function toNumber(text: string | undefined, subject: string): number {
  const number = Number(text?.replace(/^#/, ''));

  if (text === undefined || !Number.isInteger(number) || number < 1) {
    throw new GitHubError(`Give ${subject}`);
  }

  return number;
}

async function readBodyFile(path: string): Promise<string> {
  try {
    return path === STANDARD_INPUT ? await readAll(process.stdin) : await readFile(path, 'utf8');
  } catch {
    throw new GitHubError(`Cannot read the file ${path}`);
  }
}
