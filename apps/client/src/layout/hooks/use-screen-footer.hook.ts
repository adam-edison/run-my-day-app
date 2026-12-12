import { type ReactNode, useContext, useEffect } from 'react';

import { ScreenFooterContext } from '../screen-footer.context';

export function useScreenFooter(footer: ReactNode): void {
  const setFooter = useContext(ScreenFooterContext);

  useEffect(() => {
    setFooter?.(footer);
  });

  useEffect(() => () => setFooter?.(null), [setFooter]);
}
