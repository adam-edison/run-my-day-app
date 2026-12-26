import { emptyHistoryLists } from '@run-my-day/core/history-screen';
import { createContext } from 'react';

import type { LastHistory } from './history.domain';

export const LastHistoryContext = createContext<LastHistory>({
  lists: emptyHistoryLists,
  keep: () => undefined,
});
