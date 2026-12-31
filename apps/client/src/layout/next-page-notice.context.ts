import { createContext } from 'react';

import type { Notice } from './screen.domain';

export const NextPageNoticeContext = createContext<Notice>({
  message: null,
  show: () => undefined,
  close: () => undefined,
});
