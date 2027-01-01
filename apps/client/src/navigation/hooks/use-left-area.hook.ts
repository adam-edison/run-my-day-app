import type { PageArea } from '@run-my-day/core/area-pages';
import { useEffect, useEffectEvent, useRef } from 'react';

export function useLeftArea(shownArea: PageArea, onLeft: (area: PageArea) => void): void {
  const lastArea = useRef(shownArea);
  const handleLeft = useEffectEvent(onLeft);

  useEffect(() => {
    const areaBefore = lastArea.current;

    if (shownArea === 'none' || shownArea === areaBefore) {
      return;
    }

    lastArea.current = shownArea;
    handleLeft(areaBefore);
  }, [shownArea]);
}
