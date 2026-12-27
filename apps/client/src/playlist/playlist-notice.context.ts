import { createContext } from 'react';

import type { PlaylistNotice } from './playlist.domain';

export const PlaylistNoticeContext = createContext<PlaylistNotice>({
  message: null,
  show: () => undefined,
  close: () => undefined,
});
