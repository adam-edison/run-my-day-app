import type { MergeReadiness } from '../../../github/merge-readiness';
import { isReadyToTest, type PullRequestInList, type TestInList } from '../hand-test.domain';
import { make, makeIcon, writeTestTitle } from './elements';
import { describeTime } from './times';

const UNREADY_LINES: Record<Exclude<MergeReadiness, 'ready'>, string> = {
  checking: 'Its checks have not finished yet',
  conflict: 'It conflicts with main. The work stream is fixing it',
  failed: 'A check failed. The work stream is fixing it',
};

export function makePullRequestRow(pull: PullRequestInList): HTMLElement {
  const { ticketNumber, number, address, readiness, test } = pull;
  const newTab = { href: address, target: '_blank', rel: 'noopener' };
  const pullButton = {
    class: readiness === 'ready' ? 'main' : 'main plain',
    ...newTab,
    'aria-label': `Go to PR #${number} of #${ticketNumber}`,
  };
  const title = make('b', {}, writeTestTitle(pull));
  const line = make('span', {}, `Pull request #${number}`);
  const reasons = readiness === 'ready' ? [] : [make('span', {}, UNREADY_LINES[readiness])];
  const testLines = test === undefined ? [] : [describeSubmission(test)];
  const testButtons = test === undefined ? [] : [makeStepsButton(test)];
  const button = make('a', pullButton, 'Go to PR', makeIcon('open', 16));
  const link = make('a', { class: 'test', ...newTab }, title, line, ...testLines, ...reasons);
  const choices = make('div', { class: 'choices' }, ...testButtons, button);
  return make('div', { class: 'row' }, link, choices);
}

export function describeSubmission({ submission }: TestInList): HTMLElement {
  if (submission === undefined) {
    return make('span', {}, 'Every test case passed before');
  }

  const { submittedAt, passed, failed, unchecked } = submission;
  const line = make('span', {}, `Submitted ${describeTime(submittedAt)} · ${passed} passed`);

  if (failed > 0) {
    line.append(', ', make('i', { class: 'bad' }, `${failed} failed`));
  }

  if (unchecked > 0) {
    line.append(`, ${unchecked} not checked`);
  }

  return line;
}

export function makeStepsButton(test: TestInList): HTMLAnchorElement {
  const { ticketNumber } = test;
  const attributes = {
    class: isReadyToTest(test) ? 'main' : 'main plain',
    href: `#${ticketNumber}`,
    'aria-label': `Test steps of #${ticketNumber}`,
  };
  return make('a', attributes, 'Test steps');
}
