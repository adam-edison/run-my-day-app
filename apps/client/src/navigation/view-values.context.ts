import type { NewTaskValues } from '@run-my-day/core/task-view-picker';
import { createContext } from 'react';

export const ViewValuesContext = createContext<(values: NewTaskValues | null) => void>(
  () => undefined
);
