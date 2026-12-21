import { useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import type { DragEnd, StepRowsContext } from '../step-list-row.domain';

export function useRowDrag({ startDrag, endDrag }: StepRowsContext['stepActions']) {
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [heldHeight, setHeldHeight] = useState(0);
  const listHeight = useRef(0);
  const hasStarted = useRef(false);
  const hasEndedBeforeStart = useRef(false);

  return {
    draggedKey,
    heldHeight,
    measureList(event: LayoutChangeEvent): void {
      listHeight.current = event.nativeEvent.layout.height;
    },
    startRowDrag({ key }: { key: string }): void {
      if (hasEndedBeforeStart.current) {
        hasEndedBeforeStart.current = false;
        return;
      }

      hasStarted.current = true;
      setHeldHeight(listHeight.current);
      setDraggedKey(key);
      startDrag();
    },
    endRowDrag({ key, indexToKey }: DragEnd): void {
      hasEndedBeforeStart.current = !hasStarted.current;
      hasStarted.current = false;
      setHeldHeight(0);
      setDraggedKey(null);
      endDrag(key, indexToKey);
    },
  };
}
