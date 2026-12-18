import { createBottomBarMachine } from '@run-my-day/core/bottom-bar';
import { useMachine } from '@xstate/react';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

export function useBottomBarVisibility(hasBottomBar: boolean) {
  const pathname = usePathname();
  const [machine] = useState(createBottomBarMachine);
  const [snapshot, send] = useMachine(machine);
  const [bottomBarHeight, setBottomBarHeight] = useState(0);

  useEffect(() => {
    send({ type: 'pageOpened' });
  }, [pathname, send]);

  const reportScroll = useCallback(
    (offset: number, distanceToEnd: number) =>
      send({ type: 'pageScrolled', offset, distanceToEnd }),
    [send]
  );

  return {
    isBottomBarShown: hasBottomBar && snapshot.matches('shown'),
    bottomBarSpace: hasBottomBar ? bottomBarHeight : 0,
    reportScroll,
    reportBottomBarHeight: setBottomBarHeight,
  };
}
