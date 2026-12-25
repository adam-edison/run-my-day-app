import { createHash } from 'node:crypto';

import type { HandTest, TestCase } from './hand-test.domain';

const KEY_LENGTH = 16;

export function listCaseKeys(cases: TestCase[]): string[] {
  const texts = cases.map(testCase => JSON.stringify(testCase));
  return texts.map((text, index) => {
    const repeatCount = texts.slice(0, index).filter(earlier => earlier === text).length;
    const hash = createHash('sha256').update(`${text}${repeatCount}`).digest('hex');
    return hash.slice(0, KEY_LENGTH);
  });
}

export function toLastNotesKey(caseKey: string): string {
  return `last-${caseKey}`;
}

export function findNewKey(
  handTest: HandTest,
  { key, title }: { key: string; title: string }
): string | undefined {
  const newKeys = listCaseKeys(handTest.cases);
  const index = handTest.cases.findIndex(testCase => testCase.title === title);
  return newKeys.includes(key) ? key : newKeys[index];
}
