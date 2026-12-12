import { usePathname } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

const scrollDistance = 8;

export function useBottomBarVisibility() {
  const pathname = usePathname();
  const [isShown, setIsShown] = useState(true);
  const [shownPathname, setShownPathname] = useState(pathname);
  const lastOffset = useRef(0);

  if (shownPathname !== pathname) {
    setShownPathname(pathname);
    setIsShown(true);
  }

  const reportScroll = useCallback((offset: number) => {
    const distance = offset - lastOffset.current;
    const isShownNow = isShownAfterScroll(offset, distance);

    if (isShownNow === null) {
      return;
    }

    lastOffset.current = offset;
    setIsShown(isShownNow);
  }, []);

  return { isBottomBarShown: isShown, reportScroll };
}

function isShownAfterScroll(offset: number, distance: number): boolean | null {
  if (offset <= 0 || distance <= -scrollDistance) {
    return true;
  }

  if (distance >= scrollDistance) {
    return false;
  }

  return null;
}
