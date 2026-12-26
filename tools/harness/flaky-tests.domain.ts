import type { JobAnnotation } from '../github/workflow-runs';

const SUMMARY_TITLE = 'Playwright Run Summary';
const FLAKY_HEADING = /^ {2}\d+ flaky$/;
const LISTED_TEST = /^ {4}\S/;
const LINE_END = /\s*─*\s*$/;
const TEST_HEADER = /^(?:\[[^\]]+\] › )?(.+?):\d+:\d+ › (.+)$/;
const ERROR_INDENT = /^ {4}/gm;
const TITLE_START = 'Fix the flaky browser test "';
const TITLE_END = '"';
const LONGEST_TITLE = 256;
const LONGEST_NOTE_TITLE = 255;
const LONGEST_NOTE_MESSAGE = 4096;
const CUT_MARK = '…';

export interface FlakyTest {
  file: string;
  name: string;
  error: string | undefined;
}

export function findFlakyTests(annotations: JobAnnotation[]): FlakyTest[] {
  const headers = listSummaries(annotations).flatMap(listFlakyHeaders);
  return headers.flatMap(header => {
    const [, file, name] = TEST_HEADER.exec(header) ?? [];
    return file === undefined || name === undefined
      ? []
      : [{ file, name, error: findFirstError(annotations, header) }];
  });
}

export function isSummaryCut(annotations: JobAnnotation[]): boolean {
  return listSummaries(annotations).some(isMessageCut);
}

export function describeTest({ file, name }: FlakyTest): string {
  return `${file} › ${name}`;
}

export function writeTicketTitle({ name }: FlakyTest): string {
  const longestName = LONGEST_TITLE - TITLE_START.length - TITLE_END.length;
  return `${TITLE_START}${shorten(name, longestName)}${TITLE_END}`;
}

export function writeTicketBody(test: FlakyTest, runUrl: string): string {
  const { file, name } = test;
  return [
    '## Description',
    `The browser test "${name}" in \`${file}\` is flaky. ${describeTries(runUrl)}`,
    ...describeError(test),
    '## Acceptance Criteria',
    '- [ ] The cause of the failure is found and fixed.\n- [ ] The test passes on its first try.',
    markTest(test),
  ].join('\n\n');
}

export function writeRunComment(test: FlakyTest, runUrl: string): string {
  const sentence = `The test was flaky again. ${describeTries(runUrl)}`;
  return [sentence, ...describeError(test)].join('\n\n');
}

export function isTicketOfTest(ticketBody: string, test: FlakyTest): boolean {
  return ticketBody.includes(markTest(test));
}

export function hasRunLink(text: string, runUrl: string): boolean {
  return text.includes(linkRun(runUrl));
}

function listSummaries(annotations: JobAnnotation[]): string[] {
  const summaries = annotations.filter(({ title }) => title.includes(SUMMARY_TITLE));
  return summaries.map(({ message }) => message);
}

function isMessageCut(message: string): boolean {
  return message.length >= LONGEST_NOTE_MESSAGE;
}

function listFlakyHeaders(summary: string): string[] {
  const allLines = summary.split('\n');
  const lines = isMessageCut(summary) ? allLines.slice(0, -1) : allLines;
  const start = lines.findIndex(line => FLAKY_HEADING.test(line));

  if (start === -1) {
    return [];
  }

  const linesAfter = lines.slice(start + 1);
  const end = linesAfter.findIndex(line => !LISTED_TEST.test(line));
  const listed = end === -1 ? linesAfter : linesAfter.slice(0, end);
  return listed.map(tidyHeader);
}

function findFirstError(newestFirst: JobAnnotation[], header: string): string | undefined {
  const failures = newestFirst.filter(
    ({ level, title }) => level === 'failure' && isTitleOf(title, header)
  );
  const failure = failures.at(-1);

  if (failure === undefined) {
    return undefined;
  }

  const [, ...errorLines] = failure.message.split('\n');
  const error = errorLines.join('\n').replace(ERROR_INDENT, '').trim();
  return error === '' ? undefined : error;
}

function isTitleOf(title: string, header: string): boolean {
  const isCut = title.length >= LONGEST_NOTE_TITLE;
  return isCut ? header.startsWith(title) : tidyHeader(title) === header;
}

function describeTries(runUrl: string): string {
  return `It failed on its first try and passed on its second try in ${linkRun(runUrl)}.`;
}

function describeError({ error }: FlakyTest): string[] {
  return error === undefined
    ? ["The run's page does not show the error of this test."]
    : ['The first error was:', `~~~~text\n${error}\n~~~~`];
}

function linkRun(runUrl: string): string {
  return `[a run on \`main\`](${runUrl})`;
}

function markTest(test: FlakyTest): string {
  return `<!-- run-my-day-flaky-test: ${encodeURIComponent(describeTest(test))} -->`;
}

function tidyHeader(line: string): string {
  return line.replace(LINE_END, '').trim();
}

function shorten(text: string, longest: number): string {
  return text.length <= longest ? text : `${text.slice(0, longest - CUT_MARK.length)}${CUT_MARK}`;
}
