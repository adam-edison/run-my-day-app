import type { HandTest, TestCase, TestStep } from './hand-test.domain';

const FENCE = /^(\s*)(`{3,}|~{3,})/;
const TITLE = /^## Hand test for #\d+:\s*(.+)$/;
const QUOTED_TEXT = /"[^"]*"|`[^`]*`/g;
const JOINED_GOAL = /\band\b/i;
const ACTION = [
  'add|choose|clear|click|close|copy|create|delete|drag|edit|enter|go|mark|move|open|paste|pause',
  'play|press|reload|remove|rename|save|scroll|search|select|set|sign|start|stop|submit|tap|turn',
  'type|undo|wait',
].join('|');
const SECOND_ACTION = new RegExp(
  `(?:\\band\\s+|[.;]\\s+)(?:${ACTION})\\b|\\bthen\\b|\\bafter that\\b`,
  'i'
);

interface OpenFence {
  marker: string;
  indent: number;
  lines: string[];
}

interface Draft {
  title: string;
  setup: TestStep[];
  cases: TestCase[];
  list: 'setup' | 'steps' | 'expected' | undefined;
  fence: OpenFence | undefined;
  problems: string[];
}

interface LineRule {
  pattern: RegExp;
  read: (draft: Draft, match: RegExpExecArray) => void;
}

export interface ReadHandTest {
  handTest: HandTest;
  problems: string[];
}

const LINE_RULES: LineRule[] = [
  { pattern: /^\s*$/, read: () => {} },
  { pattern: TITLE, read: (draft, match) => (draft.title = match[1] ?? '') },
  { pattern: /^### (.*)$/, read: startCase },
  { pattern: /^Setup:\s*$/, read: startSetup },
  { pattern: /^Steps:\s*$/, read: draft => (draft.list = 'steps') },
  { pattern: /^Expected:\s*$/, read: draft => (draft.list = 'expected') },
  { pattern: /^(?:\s*(?:\d+\.|-)\s+)(.+)$/, read: addItem },
  { pattern: /^\s*(.+)$/, read: addText },
];

export function readHandTestText(text: string): ReadHandTest {
  const draft: Draft = {
    title: '',
    setup: [],
    cases: [],
    list: undefined,
    fence: undefined,
    problems: [],
  };
  text.split('\n').forEach(line => readLine(draft, line));
  const { title, setup, cases } = draft;
  return {
    handTest: { title, setup, cases },
    problems: [...draft.problems, ...listProblems(draft)],
  };
}

function readLine(draft: Draft, line: string): void {
  const [, indent = '', marker] = FENCE.exec(line) ?? [];

  if (draft.fence !== undefined) {
    readCodeLine(draft, draft.fence, line);
    return;
  }

  if (marker !== undefined) {
    draft.fence = { marker, indent: indent.length, lines: [] };
    return;
  }

  for (const { pattern, read } of LINE_RULES) {
    const match = pattern.exec(line);

    if (match !== null) {
      read(draft, match);
      return;
    }
  }
}

function readCodeLine(draft: Draft, fence: OpenFence, line: string): void {
  if (line.trim() !== fence.marker) {
    const ownIndent = line.length - line.trimStart().length;
    fence.lines.push(line.slice(Math.min(fence.indent, ownIndent)));
    return;
  }

  draft.fence = undefined;
  const step = findOpenSteps(draft)?.at(-1);

  if (step === undefined || step.code !== undefined) {
    draft.problems.push('Put each code block under a step, and at most one under each step.');
    return;
  }

  step.code = fence.lines.join('\n');
}

function findOpenSteps({ list, setup, cases }: Draft): TestStep[] | undefined {
  if (list === 'setup') {
    return setup;
  }

  return list === 'steps' ? cases.at(-1)?.steps : undefined;
}

function startSetup(draft: Draft): void {
  if (draft.cases.length > 0) {
    draft.problems.push('Put the "Setup:" list before the first test case.');
  }

  draft.list = 'setup';
}

function startCase(draft: Draft, match: RegExpExecArray): void {
  const heading = match[1] ?? '';
  const number = draft.cases.length + 1;
  const title = new RegExp(`^${number}\\. (\\S.*)$`).exec(heading)?.[1];

  if (title === undefined) {
    draft.problems.push(`Start the heading "${heading}" with "${number}. ", then its goal.`);
  }

  draft.cases.push({ title: (title ?? heading).trim(), steps: [], expected: [] });
  draft.list = undefined;
}

function addItem(draft: Draft, match: RegExpExecArray): void {
  const text = (match[1] ?? '').trim();
  const testCase = draft.cases.at(-1);
  const steps = findOpenSteps(draft);

  if (steps !== undefined) {
    steps.push({ text });
  } else if (testCase === undefined) {
    draft.problems.push(`Put "${text}" under "Setup:".`);
  } else if (draft.list === undefined) {
    draft.problems.push(`Case ${draft.cases.length}: put "${text}" under Steps or Expected.`);
  } else {
    testCase.expected.push(text);
  }
}

function addText(draft: Draft, match: RegExpExecArray): void {
  const text = (match[1] ?? '').trim();

  if (draft.cases.length === 0) {
    draft.problems.push(`Write "${text}" as numbered steps under "Setup:".`);
    return;
  }

  draft.problems.push(`Case ${draft.cases.length}: "${text}" is not a step or an expected result.`);
}

function listProblems(draft: Draft): string[] {
  const checks = [
    { isWrong: draft.title === '', problem: 'Start with "## Hand test for #<number>: <title>".' },
    { isWrong: draft.setup.length === 0, problem: 'Add a "Setup:" list under the title.' },
    { isWrong: draft.cases.length === 0, problem: 'Add a test case, such as "### 1. <goal>".' },
    { isWrong: draft.fence !== undefined, problem: 'Close the last code block.' },
  ];
  const headProblems = checks.filter(({ isWrong }) => isWrong).map(({ problem }) => problem);
  const setupProblems = listStepProblems('Setup', draft.setup);
  return [...headProblems, ...setupProblems, ...draft.cases.flatMap(listCaseProblems)];
}

function listCaseProblems({ title, steps, expected }: TestCase, index: number): string[] {
  const name = `Case ${index + 1}`;
  const checks = [
    { isWrong: steps.length === 0, problem: 'has no steps' },
    { isWrong: expected.length === 0, problem: 'has no expected results' },
    {
      isWrong: JOINED_GOAL.test(withoutQuotes(title)),
      problem: 'joins two goals with "and". Split it into two test cases',
    },
  ];
  const caseProblems = checks
    .filter(({ isWrong }) => isWrong)
    .map(({ problem }) => `${name} ${problem}.`);
  return [...caseProblems, ...listStepProblems(name, steps)];
}

function listStepProblems(name: string, steps: TestStep[]): string[] {
  return steps
    .filter(({ text }) => SECOND_ACTION.test(withoutQuotes(text)))
    .map(({ text }) => `${name} has a step with two actions: ${text}`);
}

function withoutQuotes(text: string): string {
  return text.replaceAll(QUOTED_TEXT, '""');
}
