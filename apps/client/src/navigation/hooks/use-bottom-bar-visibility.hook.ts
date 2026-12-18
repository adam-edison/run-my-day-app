import { createBottomBarMachine } from '@run-my-day/core/bottom-bar';
import { useMachine } from '@xstate/react';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

export function useBottomBarVisibility(isBarPage: boolean) {
  const pathname = usePathname();
  const [machine] = useState(createBottomBarMachine);
  const [snapshot, send] = useMachine(machine);
  const [barHeight, setBarHeight] = useState(0);

  useEffect(() => {
    send({ type: 'pageOpened' });
  }, [pathname, send]);

  const reportScroll = useCallback(
    (offset: number) => send({ type: 'pageScrolled', offset }),
    [send]
  );

  const measureBar = useCallback(
    (event: LayoutChangeEvent) => setBarHeight(event.nativeEvent.layout.height),
    []
  );

  return {
    isBottomBarShown: isBarPage && snapshot.matches('shown'),
    barSpace: isBarPage ? barHeight : 0,
    reportScroll,
    measureBar,
  };
}
