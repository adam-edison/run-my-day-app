import { assertEvent } from 'xstate';

import type { Completion } from '../task/completion-undo.domain';
import { toTaskProgress } from '../task/task-progress.helpers';
import type {
  TaskMenuEffects,
  TaskMenuEntry,
  TaskMenuNotice,
  TaskMenuPieceInput,
  TaskMenuRequest,
} from './task-menu.domain';

export function isOpenable({ event }: TaskMenuPieceInput): boolean {
  assertEvent(event, 'opened');
  return event.task.status !== 'archived';
}

export function toOpenedContents({ event }: TaskMenuPieceInput) {
  assertEvent(event, 'opened');
  return { task: event.task };
}

export function toRequestContents(
  effects: TaskMenuEffects,
  { context, event }: TaskMenuPieceInput
) {
  assertEvent(event, 'changeChosen');

  if (context.task === null) {
    throw new Error('A change needs the task that the menu was opened for');
  }

  const { change } = event;
  return { request: { task: context.task, changeId: effects.createId(), change }, notice: null };
}

export function toSplitRequestContents(effects: TaskMenuEffects, { event }: TaskMenuPieceInput) {
  assertEvent(event, 'splitChosen');
  const { task, split } = event;
  const parts = split.parts.map(part => ({ ...part, key: effects.createId() }));
  const change = { ...split, parts };
  return { request: { task, changeId: effects.createId(), change }, notice: null };
}

export function toChangedNotice({ context, event }: TaskMenuPieceInput): {
  notice: TaskMenuNotice;
} {
  assertEvent(event, 'changed');
  const { change } = readRequest({ context });

  if (change.type === 'split') {
    return { notice: { type: 'split', count: change.parts.length } };
  }

  const { status, due } = event.task;

  if (status === 'archived') {
    return { notice: { type: 'archived' } };
  }

  return { notice: due === null ? { type: 'dateRemoved' } : { type: 'dueMoved', due } };
}

export function toRefusedContents({ event }: TaskMenuPieceInput) {
  assertEvent(event, 'refused');
  const { rejection } = event;
  return { notice: { type: 'refused' as const, rejection } };
}

export function readRequest({ context }: Pick<TaskMenuPieceInput, 'context'>): TaskMenuRequest {
  if (context.request === null) {
    throw new Error('A change is sent only after it is chosen');
  }

  return context.request;
}

export function toMenuCompletion({
  before,
  after,
}: Pick<TaskMenuEntry, 'before' | 'after'>): Completion {
  return { before: toTaskProgress(before), after: toTaskProgress(after) };
}
