import type { QuestionInList, StreamReply } from '../hand-test.domain';
import { makeAnswer, makeReplies, makeWorkNotes } from './answer-view';
import { make, makeButton } from './elements';
import type { MessagePictures } from './message-pictures';

const NEWER = 'The work stream wrote a newer message.';

export const CHANGED = 'The work stream wrote something new. Read it before you send.';

interface BodyParts {
  targetText: HTMLElement[];
  onRead: () => void;
  pictures: MessagePictures;
}

export function chooseTarget({ question, replies }: QuestionInList): StreamReply | undefined {
  return question ?? replies.at(-1);
}

export function toSent(listed: QuestionInList, text: string): QuestionInList {
  const answer = { text, state: 'undelivered' } as const;
  return { ...listed, answer, workNotes: [], replies: [], question: undefined };
}

export function hasNewerMessage(
  shown: QuestionInList | undefined,
  listed: QuestionInList
): boolean {
  const shownIds = shown === undefined ? [] : listMessageIds(shown);
  return listMessageIds(listed).some(id => !shownIds.includes(id));
}

export function makeSendLabel(quickAnswer: string): (Node | string)[] {
  const shortcut = make('span', { 'aria-hidden': 'true' }, '⌘ Enter');
  return quickAnswer === '' ? ['Send', shortcut] : [quickAnswer];
}

export function makeNewerLine(onShow: () => void): (Node | string)[] {
  return [NEWER, ' ', makeButton({}, ['Show it'], onShow)];
}

export function makeQuestionBody(listed: QuestionInList, parts: BodyParts): HTMLElement[] {
  const { answer, workNotes, question } = listed;
  const { targetText, pictures } = parts;
  const answerPart = answer === undefined ? [] : makeAnswer(answer);
  const replyPart = makeReplyPart(listed, parts);
  const isFirst = answerPart.length === 0 && replyPart.length === 0;
  const heading = isFirst ? [] : [make('h3', {}, 'Open question')];
  const lastPart = question === undefined && replyPart.length > 0 ? [] : targetText;
  return [
    ...answerPart,
    ...makeWorkNotes(workNotes, pictures),
    ...replyPart,
    ...(question === undefined ? [] : heading),
    ...lastPart,
    ...(chooseTarget(listed) === undefined ? [] : pictures.makeOthers()),
  ];
}

function listMessageIds({ question, replies }: QuestionInList): string[] {
  return [...replies, ...(question === undefined ? [] : [question])].map(({ id }) => id);
}

function makeReplyPart(
  { replies, question }: QuestionInList,
  { targetText, onRead, pictures }: BodyParts
): HTMLElement[] {
  if (replies.length === 0) {
    return [];
  }

  const isNewestTarget = question === undefined;
  const earlier = isNewestTarget ? replies.slice(0, -1) : replies;
  return [
    make('h3', {}, 'The work stream replied'),
    ...makeReplies(earlier, pictures),
    ...(isNewestTarget ? targetText : []),
    makeButton({ class: 'main plain' }, ['Got it'], onRead),
  ];
}
