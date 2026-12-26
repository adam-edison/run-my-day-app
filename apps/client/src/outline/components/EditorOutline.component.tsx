import { usePathname, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { type EditorOutlineProps, toOutlineAction, toOutlineLocation } from '../outline.domain';
import { useOutline } from '../hooks/use-outline.hook';
import { OutlineSheet } from './OutlineSheet.component';

export function EditorOutline({ isOpen, isSaving, onClose }: EditorOutlineProps) {
  const pathname = usePathname();
  const params = useLocalSearchParams<{ id?: string; trail?: string; step?: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const trail = Array.isArray(params.trail) ? params.trail[0] : params.trail;
  const step = Array.isArray(params.step) ? params.step[0] : params.step;
  const location = useMemo(
    () => toOutlineLocation(pathname, { id, trail, step }),
    [pathname, id, trail, step]
  );
  const { status, load } = useOutline(location, isOpen, isSaving);

  return (
    <OutlineSheet
      isOpen={isOpen}
      status={status}
      onClose={onClose}
      onRetry={load}
      onPressLine={line => {
        onClose();
        const action = toOutlineAction(line, location);
        if (action.type === 'setStep') {
          router.setParams({ step: action.step });
        } else if (action.type === 'push') {
          router.push(action.href);
        }
      }}
    />
  );
}
