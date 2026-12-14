import { useRef, useState } from 'react';

import type { DueDialogState, DueFieldRefs, DuePickerKind } from '../repeat.domain';

export function useDueDialog(fieldRefs: DueFieldRefs): DueDialogState {
  const [openPicker, setOpenPicker] = useState<DuePickerKind | null>(null);
  const [isOpenedByFocus, setIsOpenedByFocus] = useState(false);
  const returningFocus = useRef<DuePickerKind | null>(null);

  return {
    openPicker,
    isOpenedByFocus,
    openOnFocus(kind: DuePickerKind): void {
      const isReturning = returningFocus.current === kind;
      returningFocus.current = null;

      if (!isReturning) {
        setIsOpenedByFocus(true);
        setOpenPicker(kind);
      }
    },
    openOnPress(kind: DuePickerKind): void {
      returningFocus.current = null;
      setIsOpenedByFocus(false);
      setOpenPicker(kind);
    },
    close(): void {
      if (openPicker === null) {
        return;
      }

      const field = fieldRefs[openPicker];
      returningFocus.current = openPicker;
      setOpenPicker(null);
      requestAnimationFrame(() => field.current?.focus());
    },
  };
}
