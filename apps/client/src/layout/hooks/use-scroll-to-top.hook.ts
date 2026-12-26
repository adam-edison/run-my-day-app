import { useCallback, useContext } from 'react';

import { PageScrollContext } from '../page-scroll.context';

export function useScrollToTop(): () => void {
  const pageScroll = useContext(PageScrollContext);
  return useCallback(() => pageScroll?.current?.scrollTo({ y: 0, animated: true }), [pageScroll]);
}
