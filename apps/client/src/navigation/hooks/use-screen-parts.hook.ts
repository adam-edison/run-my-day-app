import type { SaveStatus } from '@run-my-day/core/task-editor';
import { type ReactNode, useMemo, useState } from 'react';

import type { ScreenHeaderActions, ScreenTitleNote } from '../../layout/layout.domain';

export function useScreenParts() {
  const [footer, setFooter] = useState<ReactNode>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [titleNote, setTitleNote] = useState<ScreenTitleNote | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);
  const slots = useMemo(
    () => ({ setFooter, setHeaderActions, setTitle, setTitleNote, setSaveStatus }),
    []
  );
  return { slots, footer, headerActions, shownTitle, titleNote, saveStatus };
}
