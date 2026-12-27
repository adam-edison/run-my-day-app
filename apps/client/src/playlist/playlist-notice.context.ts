import { createContext } from 'react';

import type { Notice } from '../layout/screen.domain';

export const PlaylistNoticeContext = createContext<Notice>({
  message: null,
  show: () => undefined,
  close: () => undefined,
});
