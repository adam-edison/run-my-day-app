import type { PropsWithChildren } from 'react';

import { useNotice } from '../../layout/hooks/use-notice.hook';
import { PlaylistNoticeContext } from '../playlist-notice.context';

export function PlaylistNoticeProvider({ children }: PropsWithChildren) {
  const notice = useNotice();
  return <PlaylistNoticeContext value={notice}>{children}</PlaylistNoticeContext>;
}
