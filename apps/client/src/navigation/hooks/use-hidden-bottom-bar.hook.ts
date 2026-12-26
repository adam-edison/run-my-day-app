import { useFocusEffect } from 'expo-router';
import { useCallback, useContext } from 'react';

import { BottomBarContext } from '../bottom-bar.context';

export function useHiddenBottomBar(isHidden: boolean): void {
  const setHidden = useContext(BottomBarContext);
  const hideWhileFocused = useCallback(() => {
    setHidden(isHidden);
    return () => setHidden(false);
  }, [isHidden, setHidden]);

  useFocusEffect(hideWhileFocused);
}
