import { type RefObject, useRef } from 'react';

import type { ViewElement } from '../../layout/layout.domain';
import { useElementKeyDown } from './use-element-key-down.hook';

export function useSpaceToggle(onToggle: () => void): RefObject<ViewElement | null> {
  const toggleRef = useRef<ViewElement>(null);
  useElementKeyDown({ elementRef: toggleRef, onKeyDown: toSpaceToggle(onToggle) });
  return toggleRef;
}

function toSpaceToggle(onToggle: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === ' ') {
      event.preventDefault();
      onToggle();
    }
  };
}
