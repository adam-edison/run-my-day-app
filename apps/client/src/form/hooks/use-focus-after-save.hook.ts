import { type ComponentRef, useEffect, useRef } from 'react';
import type { TextInput } from 'react-native';

export function useFocusAfterSave(isSaving: boolean) {
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const wasSaving = useRef(isSaving);

  useEffect(() => {
    if (wasSaving.current && !isSaving) {
      fieldRef.current?.focus();
    }

    wasSaving.current = isSaving;
  }, [isSaving]);

  return fieldRef;
}
