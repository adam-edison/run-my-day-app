import type { PropsWithChildren } from 'react';

import { useRunPages } from '../hooks/use-routine-run.hook';
import { RunPageContext } from '../routine-run.context';

export function RunPagesProvider({ children }: PropsWithChildren) {
  const page = useRunPages();
  return <RunPageContext value={page}>{children}</RunPageContext>;
}
