import type { NextDateRequest } from './task-request.domain';
import type { Task } from './task.domain';

export type NextDate = { type: 'found'; dueDate: string } | { type: 'none' };

export type NextDateMove = { type: 'found'; request: NextDateRequest } | { type: 'none' };

export type NextDateRefusal = 'taskLocked' | 'repeatDoesNotFit';

export type NextDateResult =
  { type: 'moved'; task: Task } | { type: 'refused'; refusal: NextDateRefusal };
