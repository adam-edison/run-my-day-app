import type { ListedCase, ListedHandTest } from './hand-test.domain';

const QUOTE_LENGTH = 300;
const NEXT_STEP =
  'Follow the hand-test skill. Handle each failed test case and each note as section 3 says. ' +
  'When every test case passed and no note asks for a change, continue with section 4.';

export function writeResultsMessage(
  { ticketNumber, cases }: ListedHandTest,
  toPath: (fileName: string) => string
): string {
  const lines = cases.map(listed => describeCase(listed, toPath));
  return [
    `The developer sent the results of the hand test for #${ticketNumber}:`,
    lines.join('\n'),
    NEXT_STEP,
  ].join('\n\n');
}

export function writeAnswerMessage({ question, text }: { question: string; text: string }): string {
  const end = question.length > QUOTE_LENGTH ? '…' : '';
  const quote = `${question.slice(0, QUOTE_LENGTH)}${end}`.replaceAll('\n', '\n> ');
  return [
    'The developer answered on the hand test page. They answered your message that starts with:',
    `> ${quote}`,
    'This is their answer:',
    text,
  ].join('\n\n');
}

export function writeProblemMessage(ticketNumber: number, reason: string): string {
  return [
    `The hand test of #${ticketNumber} waits for the developer, but its branch or its app needs a fix:`,
    reason,
    'Fix the cause, and then follow section 1 of the hand-test skill again.',
  ].join('\n\n');
}

export function writeConflictMessage(ticketNumber: number): string {
  return [
    `The newest main conflicts with the branch of #${ticketNumber}, so its pull request cannot merge.`,
    'Solve the conflict now with the script of section 1 of the hand-test skill. ' +
      'Ask for a new hand test only when the solution changes what the developer tested.',
    'Then tell the developer in one sentence that the conflict is solved. ' +
      'Repeat what you last asked them, such as the merge or an open question.',
  ].join('\n\n');
}

export function writeFailedCheckMessage(ticketNumber: number, pullNumber: number): string {
  return [
    `A check of pull request #${pullNumber} for #${ticketNumber} failed, so it cannot merge.`,
    `Find the cause with \`checks list ${pullNumber}\` of the github skill, fix it, and push. ` +
      'When the cause is outside the branch, such as a time limit, run the check again.',
    'Then tell the developer in one sentence what you fixed. ' +
      'Repeat what you last asked them, such as the merge or an open question.',
  ].join('\n\n');
}

function describeCase(
  { number, testCase, entry }: ListedCase,
  toPath: (fileName: string) => string
): string {
  const start = `${number}. ${testCase.title}: ${entry.result ?? 'not checked'}`;

  if (entry.isSent) {
    return entry.result === null ? start : `${start}, as sent before`;
  }

  const notes = entry.notes.trim();
  const noteLines = notes === '' ? [] : [`   Notes: ${notes.replaceAll('\n', '\n   ')}`];
  const pictures = entry.screenshots.map(fileName => `   Screenshot: ${toPath(fileName)}`);
  return [start, ...noteLines, ...pictures].join('\n');
}
