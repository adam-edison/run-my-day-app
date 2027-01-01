import { createContext, useContext } from 'react';

import type { useBlockEditor } from './hooks/use-block-editor.hook';

export const BlockEditorContext = createContext<ReturnType<typeof useBlockEditor> | null>(null);

export function useOpenBlock(): ReturnType<typeof useBlockEditor> {
  const editor = useContext(BlockEditorContext);

  if (editor === null) {
    throw new Error('This page needs an open block editor around it.');
  }

  return editor;
}
