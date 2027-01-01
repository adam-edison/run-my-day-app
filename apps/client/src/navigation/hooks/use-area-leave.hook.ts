import { useContext } from 'react';

import { ShownAreaContext } from '../shown-area.context';
import { useLeftArea } from './use-left-area.hook';

export function useAreaLeave(onLeave: () => void): void {
  const shownArea = useContext(ShownAreaContext);
  useLeftArea(shownArea, onLeave);
}
