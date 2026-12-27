import {
  expandAllHeaders,
  noExpandedHeaders,
  type NoteText,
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
    toTextHeaders(place: string): TextHeaders {
      return {
        expandedKeys: expanded[place] ?? [],
        switchHeader: key => setExpanded(current => switchHeader(current, { place, key })),
        expandAll: text => setExpanded(current => expandAllHeaders(current, [{ place, text }])),
      };
    },
    toAllSwitch: (texts: NoteText[]) => toAllHeadersSwitch(expanded, texts),
    switchAll: (texts: NoteText[]) => setExpanded(current => switchAllHeaders(current, texts)),
  };
}
