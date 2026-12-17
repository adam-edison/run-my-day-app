import { createBottomBarMachine, type PageScroll } from '@run-my-day/core/bottom-bar';
import { useMachine } from '@xstate/react';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

export function useBottomBarVisibility() {
  const pathname = usePathname();
  const [machine] = useState(createBottomBarMachine);
  const [snapshot, send] = useMachine(machine);

  useEffect(() => {
    send({ type: 'pageOpened' });
  }, [pathname, send]);

  const reportScroll = useCallback(
    (scroll: PageScroll) => send({ type: 'pageScrolled', ...scroll }),
    [send]
  );

  return { isBottomBarShown: snapshot.matches('shown'), reportScroll };
}
