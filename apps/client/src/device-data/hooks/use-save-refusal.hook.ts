import { useCallback } from 'react';

import type { SaveRefusalInput } from '../device-data.domain';
import { useRecordedRefusal } from './use-recorded-refusal.hook';

export function useSaveRefusal<Rejection extends string>({
  itemId,
  isOpen,
  isRejection,
  send,
}: SaveRefusalInput<Rejection>): void {
  const showRefusal = useCallback(
    (refusal: string) => {
      if (isRejection(refusal)) {
        send({ type: 'saveRefused', rejection: refusal });
      }
    },
    [isRejection, send]
  );
  useRecordedRefusal(itemId, isOpen, showRefusal);
}
