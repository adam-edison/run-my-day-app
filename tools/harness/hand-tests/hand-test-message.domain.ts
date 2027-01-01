import type { ListedCase, ListedHandTest } from './hand-test.domain';

const REPLY_RULES = [
  'The developer reads your replies in this chat. The hand test page shows only the hand test. ' +
    'Follow these rules in every full reply from now on, also when a skill on your branch says ' +
    'something else:',
  '- Answer each question of the developer first, before anything else.',
  '- Then ask for at most one thing in each message. ' +
    'Ask for the next one after the developer replies.',
  '- Tell the whole situation in the message, so that the developer can answer it without ' +
    'opening or remembering anything.',
  '- Send a picture of the situation with `SendUserFile` right before each message that asks ' +
    'for something. Draw one when there is none, also for a sound or a moment.',
  '- Put the address of the hand test or the pull request in each message that asks for it.',
].join('\n');
const OPEN_QUESTION = [
  'When the developer has not answered your last question yet,',
  'ask it again at the end of that message.',
].join(' ');

export const HARNESS_LINE = 'The harness wrote this message, and not the developer.';

const NEXT_STEP =
  'Follow the hand-test skill. Handle each failed test case and each note as section 3 says. ' +
  'When every test case passed and no note asks for a change, continue with section 4.';

export function writeResultsMessage(
  { ticketNumber, cases }: ListedHandTest,
  toPath: (fileName: string) => string
): string {
  const lines = cases.map(listed => describeCase(listed, toPath));
  const title = `The developer sent the results of the hand test for #${ticketNumber}:`;
  return [title, lines.join('\n'), NEXT_STEP, REPLY_RULES].join('\n\n');
}

export function writeProblemMessage(ticketNumber: number, reason: string): string {
  return [
    `The hand test of #${ticketNumber} waits for the developer, but its branch or its app needs a fix:`,
    reason,
    'Fix the cause, and then follow section 1 of the hand-test skill again.',
    HARNESS_LINE,
  ].join('\n\n');
}

export function writeConflictMessage(ticketNumber: number): string {
  return [
    `The newest main conflicts with the branch of #${ticketNumber}, so its pull request cannot merge.`,
    'Solve the conflict now with the script of section 4 of the hand-test skill. ' +
      'Ask for a new hand test only when the solution changes what the developer tested.',
    `Then tell the developer in one sentence that the conflict is solved. ${OPEN_QUESTION}`,
    HARNESS_LINE,
  ].join('\n\n');
}

export function writeFailedCheckMessage(ticketNumber: number, pullNumber: number): string {
  return [
    `A check of pull request #${pullNumber} for #${ticketNumber} failed, so it cannot merge.`,
    `Find the cause with \`checks list ${pullNumber}\` of the github skill, fix it, and push. ` +
      'When the cause is outside the branch, such as a time limit, run the check again.',
    `Then tell the developer in one sentence what you fixed. ${OPEN_QUESTION}`,
    HARNESS_LINE,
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
