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
  setup: TestStep[];
  cases: TestCase[];
}

export interface CaseEntry {
  result: CaseResult | null;
  notes: string;
  screenshots: string[];
  isSent: boolean;
  passedAt: string | null;
}

export type LastNotes = Pick<CaseEntry, 'notes' | 'screenshots'>;

export type CaseLabel = 'New' | 'Changed' | 'Test again';

export interface ListedCase {
  key: string;
  number: number;
  testCase: TestCase;
  entry: CaseEntry;
  lastNotes: LastNotes | undefined;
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
  refusedCommit: string | null;
  refusedMain: string | null;
  isMainMerged: boolean;
}

export interface ListedHandTest {
  ticketNumber: number;
  title: string;
  setup: TestStep[];
  revision: number;
  revisedAt: string;
  needsApp: boolean;
  app: HandTestApp;
  cases: ListedCase[];
  submission: Submission | undefined;
  isWaiting: boolean;
}

export const NEW_APP: HandTestApp = {
  state: 'starting',
  address: null,
  commit: null,
  triedAt: null,
  refusedCommit: null,
  refusedMain: null,
  isMainMerged: false,
};

export const EMPTY_ENTRY: CaseEntry = {
  result: null,
  notes: '',
  screenshots: [],
  isSent: false,
  passedAt: null,
};

export function hasContent(entry: CaseEntry): boolean {
  return entry.result !== null || hasNotes(entry);
}

export function hasNotes({ notes, screenshots }: LastNotes): boolean {
  return notes.trim() !== '' || screenshots.length > 0;
}

export function isPassedBefore({ result, isSent, passedAt }: CaseEntry): boolean {
  return result === 'passed' && isSent && passedAt !== null;
}

export function isStarted({ cases }: ListedHandTest): boolean {
  return cases.some(({ entry }) => !entry.isSent && hasContent(entry));
}
