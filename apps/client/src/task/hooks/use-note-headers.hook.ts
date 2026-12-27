import {
  expandHeaders,
  noCollapsedHeaders,
  type NoteText,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from '@run-my-day/core/task-notes';
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import type { TextHeaders } from '../notes.domain';

export function useNoteHeaders() {
  const [collapsed, setCollapsed] = useState(noCollapsedHeaders);
  const taskNavigation = useNavigation();

  useEffect(
    () => taskNavigation.addListener('blur', () => setCollapsed(noCollapsedHeaders)),
    [taskNavigation]
  );

  return {
    toTextHeaders(place: string): TextHeaders {
      return {
        collapsedKeys: collapsed[place] ?? [],
        switchHeader: key => setCollapsed(current => switchHeader(current, { place, key })),
        expandAll: () => setCollapsed(current => expandHeaders(current, place)),
      };
    },
    toAllSwitch: (texts: NoteText[]) => toAllHeadersSwitch(collapsed, texts),
    switchAll: (texts: NoteText[]) => setCollapsed(current => switchAllHeaders(current, texts)),
  };
}
