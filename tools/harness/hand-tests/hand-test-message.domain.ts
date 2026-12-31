import type { ListedCase, ListedHandTest } from './hand-test.domain';

const QUOTE_LENGTH = 300;
const FROM_DEVELOPER =
  /^(?:The developer answered on the hand test page|The developer sent the results|New on GitHub from the developer:)/m;
const RESULTS_START = 'The developer sent the results of the hand test for';
const ANSWER_START = 'This is their answer:';
const CASE_WITH_NOTES =
  /^(\d+\. .+): (?:passed|failed|not checked)\n {3}Notes: (.*(?:\n {3}(?!Screenshot: ).*)*)/gm;
const KEEPS_QUESTIONS =
  'An open question stays on the hand test page, so never ask it again. When it no longer ' +
  'applies, start a line of your message with "I take my question back." The page then removes it.';
const REPLY_RULES = [
  'The developer reads your replies on the hand test page. Follow these rules in every full ' +
    'reply from now on, also when a skill on your branch says something else:',
  '- Answer each question of the developer first, before anything else.',
  '- Send each picture with `SendUserFile`. Then put it directly under the sentence that it ' +
    'belongs to, as `![What you see](file-name.png)`. ' +
    'The page moves every other picture to the end.',
  '- Start a message that only reports your progress with "You can wait." ' +
    'The page folds it away below your replies.',
  '- A reply stays on the page until the developer has read it, so never repeat an earlier one.',
  `- ${KEEPS_QUESTIONS}`,
].join('\n');

export const HARNESS_LINE = 'The harness wrote this message, and not the developer.';

const NEXT_STEP =
  'Follow the hand-test skill. Handle each failed test case and each note as section 3 says. ' +
  'When every test case passed and no note asks for a change, continue with section 4.';

export function writeResultsMessage(
  { ticketNumber, cases }: ListedHandTest,
  toPath: (fileName: string) => string
): string {
  const lines = cases.map(listed => describeCase(listed, toPath));
  return [`${RESULTS_START} #${ticketNumber}:`, lines.join('\n'), NEXT_STEP, REPLY_RULES].join(
    '\n\n'
  );
}

export function writeAnswerMessage({ question, text }: { question: string; text: string }): string {
  const end = question.length > QUOTE_LENGTH ? '…' : '';
  const quote = `${question.slice(0, QUOTE_LENGTH)}${end}`.replaceAll('\n', '\n> ');
  return [
    'The developer answered on the hand test page. They answered your message that starts with:',
    `> ${quote}`,
    ANSWER_START,
    text,
    REPLY_RULES,
  ].join('\n\n');
}

export function hasAnswer(message: string, text: string): boolean {
  return message.includes(`${ANSWER_START}\n\n${text}`);
}

export function readResultNotes(message: string): string | undefined {
  if (!message.includes(RESULTS_START)) {
    return undefined;
  }

  const notes = [...message.matchAll(CASE_WITH_NOTES)].map(
    ([, title, text]) => `${title}\n   Note: ${text}`
  );
  return notes.length === 0 ? undefined : notes.join('\n\n');
}

export function writeProblemMessage(ticketNumber: number, reason: string): string {
  return [
    `The hand test of #${ticketNumber} waits for the developer, but its branch or its app needs a fix:`,
    reason,
    'Fix the cause, and then follow section 1 of the hand-test skill again.',
    `${HARNESS_LINE} ${KEEPS_QUESTIONS}`,
  ].join('\n\n');
}

export function writeConflictMessage(ticketNumber: number): string {
  return [
    `The newest main conflicts with the branch of #${ticketNumber}, so its pull request cannot merge.`,
    'Solve the conflict now with the script of section 1 of the hand-test skill. ' +
      'Ask for a new hand test only when the solution changes what the developer tested.',
    'Then tell the developer in one sentence that the conflict is solved.',
    `${HARNESS_LINE} ${KEEPS_QUESTIONS}`,
  ].join('\n\n');
}

export function writeFailedCheckMessage(ticketNumber: number, pullNumber: number): string {
  return [
    `A check of pull request #${pullNumber} for #${ticketNumber} failed, so it cannot merge.`,
    `Find the cause with \`checks list ${pullNumber}\` of the github skill, fix it, and push. ` +
      'When the cause is outside the branch, such as a time limit, run the check again.',
    'Then tell the developer in one sentence what you fixed.',
    `${HARNESS_LINE} ${KEEPS_QUESTIONS}`,
  ].join('\n\n');
}

export function isHarnessNotice(text: string): boolean {
  return text.includes(HARNESS_LINE) && !FROM_DEVELOPER.test(text);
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
