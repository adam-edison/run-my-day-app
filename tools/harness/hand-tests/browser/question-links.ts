import type { QuestionInList } from '../hand-test.domain';
import { make, makeIcon } from './elements';

export function makeQuestionLinks({
  ticketNumber,
  chatAddress,
  test,
}: QuestionInList): HTMLElement[] {
  const chat = {
    class: 'main plain',
    href: chatAddress ?? '',
    target: '_blank',
    rel: 'noopener',
    'aria-label': `Claude chat of #${ticketNumber}`,
  };
  const steps = {
    class: 'main plain',
    href: `#${ticketNumber}`,
    'aria-label': `Test steps of #${ticketNumber}`,
  };
  return [
    ...(test === undefined ? [] : [make('a', steps, 'Test steps')]),
    ...(chatAddress === undefined ? [] : [make('a', chat, 'Claude chat', makeIcon('open', 16))]),
  ];
}
