import {
  changeNoteText,
  noExpandedHeaders,
  type NoteText,
  startNoteEdit,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from '@run-my-day/core/task-notes';
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import type { TextHeaders } from '../notes.domain';

export function useNoteHeaders() {
  const [expanded, setExpanded] = useState(noExpandedHeaders);
  const taskNavigation = useNavigation();

  useEffect(
    () => taskNavigation.addListener('blur', () => setExpanded(noExpandedHeaders)),
    [taskNavigation]
  );

  return {
    toTextHeaders({ place, text }: NoteText): TextHeaders {
      return {
        expandedKeys: expanded.keys[place] ?? [],
        switchHeader: key => setExpanded(current => switchHeader(current, { place, key })),
        startEdit: () => setExpanded(current => startNoteEdit(current, { place, text })),
        changeText: after =>
          setExpanded(current => changeNoteText(current, { place, before: text, after })),
      };
    },
    toAllSwitch: (texts: NoteText[]) => toAllHeadersSwitch(expanded, texts),
    switchAll: (texts: NoteText[]) => setExpanded(current => switchAllHeaders(current, texts)),
  };
}
