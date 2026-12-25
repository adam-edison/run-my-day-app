import { createHash } from 'node:crypto';

const KEY_LENGTH = 16;

export type CaseResult = 'passed' | 'failed';

export type AppState = 'starting' | 'updating' | 'ready' | 'failed' | 'fixing';

export interface TestStep {
  text: string;
  code?: string;
}

export interface TestCase {
  title: string;
  steps: TestStep[];
  expected: string[];
}

export interface HandTest {
  title: string;
  preconditions: string;
  cases: TestCase[];
}

export interface CaseEntry {
  result: CaseResult | null;
  notes: string;
  screenshots: string[];
  isSent: boolean;
  passedAt: string | null;
}

export type CaseLabel = 'New' | 'Changed' | 'Test again';

export interface ListedCase {
  key: string;
  number: number;
  testCase: TestCase;
  entry: CaseEntry;
  label: CaseLabel | undefined;
}

export interface Submission {
  submittedAt: string;
  passed: number;
  failed: number;
  unchecked: number;
}

export interface HandTestApp {
  state: AppState;
  address: string | null;
  commit: string | null;
  triedAt: string | null;
  refusedMain: string | null;
}

export interface ListedHandTest {
  ticketNumber: number;
  title: string;
  preconditions: string;
  revision: number;
  revisedAt: string;
  needsApp: boolean;
  app: HandTestApp;
  cases: ListedCase[];
  submission: Submission | undefined;
  isWaiting: boolean;
}

export const EMPTY_ENTRY: CaseEntry = {
  result: null,
  notes: '',
  screenshots: [],
  isSent: false,
  passedAt: null,
};

export function listCaseKeys(cases: TestCase[]): string[] {
  const texts = cases.map(testCase => JSON.stringify(testCase));
  return texts.map((text, index) => {
    const repeatCount = texts.slice(0, index).filter(earlier => earlier === text).length;
    const hash = createHash('sha256').update(`${text}${repeatCount}`).digest('hex');
    return hash.slice(0, KEY_LENGTH);
  });
}

export function hasContent({ result, notes, screenshots }: CaseEntry): boolean {
  return result !== null || notes.trim() !== '' || screenshots.length > 0;
}

export function isPassedBefore({ result, isSent, passedAt }: CaseEntry): boolean {
  return result === 'passed' && isSent && passedAt !== null;
}

export function isStarted({ cases }: ListedHandTest): boolean {
  return cases.some(({ entry }) => !entry.isSent && hasContent(entry));
}
