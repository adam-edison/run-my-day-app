import { createContext } from 'react';

import type { ConnectionView } from './connection.domain';

export const ConnectionContext = createContext<ConnectionView>({
  status: 'online',
  offlineCauses: [],
  hasUnseenCause: false,
  markCausesSeen: () => undefined,
});
