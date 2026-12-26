import { useInsertionEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { readDialogOpener, returnLostFocus } from '../focus-return';

export function useFocusReturn(isOpen: boolean, onDismiss?: () => void) {
  const openerRef = useRef<HTMLElement | null>(null);

  useInsertionEffect(() => {
    if (isOpen && Platform.OS === 'web') {
      openerRef.current = readDialogOpener();
    }
  }, [isOpen]);

  return () => {
    if (Platform.OS === 'web') {
      returnLostFocus(openerRef.current);
    }
    onDismiss?.();
  };
}
