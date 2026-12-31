import type { PropsWithChildren } from 'react';

import { useNotice } from '../hooks/use-notice.hook';
import { NextPageNoticeContext } from '../next-page-notice.context';

export function NextPageNoticeProvider({ children }: PropsWithChildren) {
  const notice = useNotice();
  return <NextPageNoticeContext value={notice}>{children}</NextPageNoticeContext>;
}
