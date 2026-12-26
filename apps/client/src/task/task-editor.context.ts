import { createContext, useContext } from 'react';

import type { OpenTask } from './open-task.domain';

export const TaskEditorContext = createContext<OpenTask | null>(null);

export function useOpenTask(): OpenTask {
  const openTask = useContext(TaskEditorContext);

  if (openTask === null) {
    throw new Error('This page needs an open task editor around it.');
  }

  return openTask;
}
