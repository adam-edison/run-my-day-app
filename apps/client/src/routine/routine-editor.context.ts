import { createContext, useContext } from 'react';

import type { useRoutineEditor } from './hooks/use-routine-editor.hook';

export const RoutineEditorContext = createContext<ReturnType<typeof useRoutineEditor> | null>(null);

export function useOpenRoutine(): ReturnType<typeof useRoutineEditor> {
  const editor = useContext(RoutineEditorContext);

  if (editor === null) {
    throw new Error('This page needs an open routine editor around it.');
  }

  return editor;
}
