import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { TabLockState } from '../device-data.domain';

export function useTabLock(): TabLockState {
  const { tabLock } = useAppClients();
  const [state, setState] = useState<TabLockState>('checking');

  useEffect(() => tabLock.start(setState), [tabLock]);

  return state;
}
