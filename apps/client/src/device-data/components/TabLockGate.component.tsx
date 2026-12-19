import type { ReactNode } from 'react';

import { useTabLock } from '../hooks/use-tab-lock.hook';
import { OpenInAnotherTab } from './OpenInAnotherTab.component';

export function TabLockGate({ children }: { children: ReactNode }) {
  const state = useTabLock();

  if (state === 'checking') {
    return null;
  }

  return state === 'held' ? children : <OpenInAnotherTab />;
}
