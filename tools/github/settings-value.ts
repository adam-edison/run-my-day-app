import { readFileSync } from 'node:fs';

import { GitHubError } from './github.error';

export interface SettingsValue {
  record: Record<string, unknown>;
  key: string;
  label: string;
  path: string;
}

export function parseSettings(path: string): Record<string, unknown> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new GitHubError(`Cannot read the harness settings file ${path}. It must hold JSON.`);
  }

  if (!isRecord(parsed)) {
    throw new GitHubError(`The harness settings file ${path} must hold a JSON object.`);
  }

  return parsed;
}

export function readObject(value: SettingsValue): Record<string, unknown> {
  const found = value.record[value.key];

  if (!isRecord(found)) {
    throw describeWrongValue(value, 'an object');
  }

  return found;
}

export function readText(value: SettingsValue): string {
  const found = value.record[value.key];

  if (typeof found !== 'string' || found.trim() === '') {
    throw describeWrongValue(value, 'a text value');
  }

  return found;
}

export function readWholeNumber(value: SettingsValue, lowest = 1): number {
  const found = value.record[value.key];

  if (typeof found !== 'number' || !Number.isInteger(found) || found < lowest) {
    throw describeWrongValue(value, `a whole number, ${lowest} or more`);
  }

  return found;
}

export function readChoice<Choice extends string>(
  value: SettingsValue,
  choices: readonly Choice[]
): Choice {
  const found = value.record[value.key];
  const choice = choices.find(known => known === found);

  if (choice === undefined) {
    const list = new Intl.ListFormat('en', { type: 'disjunction' });
    throw describeWrongValue(value, list.format(choices));
  }

  return choice;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeWrongValue({ key, label, path }: SettingsValue, kind: string): GitHubError {
  return new GitHubError(`The harness settings file ${path} needs "${label}${key}" as ${kind}.`);
}
