import { assertEvent } from 'xstate';

import type {
  TaskMenuEffects,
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

export function toChangedNotice({ event }: TaskMenuPieceInput): { notice: TaskMenuNotice } {
  assertEvent(event, 'changed');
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
