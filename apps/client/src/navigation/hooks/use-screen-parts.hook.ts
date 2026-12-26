import { type ReactNode, useMemo, useState } from 'react';

import type {
  ScreenHeaderActions,
  ScreenSaveStatus,
  ScreenTitleNote,
  ScreenToast,
} from '../../layout/screen.domain';

export function useScreenParts() {
  const [tools, setTools] = useState<ReactNode>(null);
  const [toast, setToast] = useState<ScreenToast | null>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [titleNote, setTitleNote] = useState<ScreenTitleNote | null>(null);
  const [saveStatus, setSaveStatus] = useState<ScreenSaveStatus | null>(null);
  const slots = useMemo(
    () => ({ setTools, setToast, setHeaderActions, setTitle, setTitleNote, setSaveStatus }),
    []
  );
  return { slots, tools, toast, headerActions, shownTitle, titleNote, saveStatus };
}
