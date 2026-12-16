import { readFileSync } from 'node:fs';

const [file] = process.argv.slice(2);
if (!file) {
  throw new Error('Usage: tsx check-format.mts /tmp/test-steps-<number>.md');
}

const text = readFileSync(file, 'utf8');
const problems: string[] = [];
const [head, ...cases] = text.split(/^## /m);
const preconditions = head.match(/^Preconditions:(.*)$/m)?.[1] ?? '';

const titleProblem = 'The title must start with "# Hand test for #<number>: ".';
const addressPattern = /https?:\/\/localhost:\d+/;
const sizePattern = /\d+ by \d+ pixels|desktop-width|393 pixels/;
const headProblems: [boolean, string][] = [
  [!/^# Hand test for #\d+: /m.test(head), titleProblem],
  [!preconditions, 'A "Preconditions:" line must follow the title.'],
  [!addressPattern.test(preconditions), "The preconditions must give the copy's address."],
  [!sizePattern.test(preconditions), 'The preconditions must give the window size.'],
  [!/hand-test@example\.com/.test(preconditions), 'The preconditions must say how to sign in.'],
];
for (const [failed, problem] of headProblems) if (failed) problems.push(problem);
const noCasesProblem = 'The hand test needs at least one "## <number>. <goal>" test case.';
if (cases.length === 0) problems.push(noCasesProblem);

const extraAction = /,\s+(and|then)\s+|;\s|\.\s+[A-Z]|\b(then|and then|after that)\b|\band (press|type|choose|open|tap|click|reload|go|select|add|set|wait)\b/i;

cases.forEach((block, index) => {
  const heading = block.split('\n')[0];
  const name = `Case ${index + 1}`;
  if (!new RegExp(`^${index + 1}\\. \\S`).test(heading)) problems.push(`${name}: its heading must be "## ${index + 1}. <goal>".`);
  const unquotedHeading = heading.replace(/"[^"]*"/g, '""');
  const twoBehaviors = `${name}: its goal joins two behaviors with "and". Split it into two test cases.`;
  if (/\band\b/i.test(unquotedHeading)) problems.push(twoBehaviors);
  const stepsAt = block.search(/^Steps:\s*$/m);
  const expectedAt = block.search(/^Expected:\s*$/m);
  if (stepsAt < 0) problems.push(`${name}: it needs a "Steps:" list.`);
  if (expectedAt < 0) problems.push(`${name}: it needs an "Expected:" list.`);
  if (stepsAt < 0 || expectedAt < 0) return;
  if (expectedAt < stepsAt) problems.push(`${name}: "Expected:" must follow "Steps:".`);
  const steps = block.slice(stepsAt, expectedAt).split('\n').filter(line => /^\d+\.\s/.test(line));
  const expected = block.slice(expectedAt).split('\n').filter(line => /^- \S/.test(line));
  if (steps.length === 0) problems.push(`${name}: its Steps list is empty.`);
  if (expected.length === 0) problems.push(`${name}: its Expected list is empty.`);
  steps.forEach((step, stepIndex) => {
    if (!step.startsWith(`${stepIndex + 1}. `)) problems.push(`${name}, step ${stepIndex + 1}: number the steps 1, 2, 3 in order.`);
    const withoutQuotes = step.replace(/"[^"]*"/g, '""');
    if (extraAction.test(withoutQuotes.replace(/^\d+\.\s+/, ''))) {
      problems.push(`${name}, step ${stepIndex + 1}: give it one action only: ${step}`);
    }
  });
});

if (problems.length > 0) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log('FORMAT OK');
