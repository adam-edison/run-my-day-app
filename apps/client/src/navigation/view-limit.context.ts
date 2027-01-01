import type { TaskViewLimit } from '@run-my-day/core/task-view';
import { createContext } from 'react';

export const ViewLimitContext = createContext<{
  limit: TaskViewLimit | null;
  share: (limit: TaskViewLimit | null) => void;
}>({ limit: null, share: () => undefined });
