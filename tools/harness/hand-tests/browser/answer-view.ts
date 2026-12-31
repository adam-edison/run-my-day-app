import type { AnswerInList, AnswerState, StreamReply } from '../hand-test.domain';
import { make } from './elements';
import type { MessagePictures } from './message-pictures';
import { formatMessage } from './message-view';

const LONGEST_OPEN_TEXT = 300;
const ANSWER_LINES: Record<AnswerState, string> = {
  undelivered: 'Sent. The work stream gets it soon.',
  undeliveredWhileBusy: 'Sent. The work stream gets it when its current work ends.',
  working: 'The work stream is working on it.',
  delivered: 'The work stream has it, and has not replied yet.',
  replied: '',
  repliedWhileWorking: 'The work stream replied, and is still working.',
};

export function makeAnswer({ text, state }: AnswerInList): HTMLElement[] {
  const isOpen: Record<string, string> = text.length > LONGEST_OPEN_TEXT ? {} : { open: '' };
  const line = ANSWER_LINES[state];
  const status = line === '' ? [] : [make('p', { class: 'soft', role: 'status' }, line)];
  return [
    make('details', isOpen, make('summary', {}, 'You wrote'), make('p', { class: 'sent' }, text)),
    ...status,
  ];
}

export function makeWorkNotes(notes: string[], pictures: MessagePictures): HTMLElement[] {
  const texts = notes.map(note =>
    make('div', { class: 'reply soft' }, ...formatMessage(note, pictures))
  );
  return texts.length === 0 ? [] : [make('h3', {}, 'What the work stream wrote so far'), ...texts];
}

export function makeReplies(replies: StreamReply[], pictures: MessagePictures): HTMLElement[] {
  return replies.map(({ text }) =>
    make('div', { class: 'reply' }, ...formatMessage(text, pictures))
  );
}

export function makeOtherMessages(
  messages: StreamReply[],
  pictures: MessagePictures
): HTMLElement[] {
  const label = `Other messages (${messages.length})`;
  return messages.length === 0
    ? []
    : [make('details', {}, make('summary', {}, label), ...makeReplies(messages, pictures))];
}
