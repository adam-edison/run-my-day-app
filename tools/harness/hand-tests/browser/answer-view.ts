import type { AnswerInList, AnswerState } from '../hand-test.domain';
import { make } from './elements';

const ANSWER_LINES: Record<AnswerState, string> = {
  undelivered: 'Sent. The work stream gets it soon.',
  undeliveredWhileBusy: 'Sent. The work stream gets it when its current work ends.',
  working: 'The work stream is working on it.',
  delivered: 'The work stream has it, and has not replied yet.',
};

export function makeAnswer({ text, state }: AnswerInList): HTMLElement[] {
  return [
    make('h3', {}, 'You wrote'),
    make('p', {}, text),
    make('p', { class: 'soft', role: 'status' }, ANSWER_LINES[state]),
  ];
}
