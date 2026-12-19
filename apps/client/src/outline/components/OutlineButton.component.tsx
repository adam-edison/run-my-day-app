import ListTree from 'lucide-react-native/icons/list-tree';
import { usePathname, useLocalSearchParams, useRouter } from 'expo-router';
import { useContext, useMemo, useState } from 'react';

import { SaveStatusContext } from '../../layout/save-status.context';
import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { toOutlineAction, toOutlineLocation } from '../outline.domain';
import { outlineMessages } from '../outline.messages';
import { useOutline } from '../hooks/use-outline.hook';
import { OutlineSheet } from './OutlineSheet.component';

export function OutlineButton() {
  const pathname = usePathname();
  const params = useLocalSearchParams<{ id?: string; trail?: string; step?: string }>();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const trail = Array.isArray(params.trail) ? params.trail[0] : params.trail;
  const step = Array.isArray(params.step) ? params.step[0] : params.step;
  const location = useMemo(
    () => toOutlineLocation(pathname, { id, trail, step }),
    [pathname, id, trail, step]
  );
  const saveStatus = useContext(SaveStatusContext);
  const { status, load } = useOutline(location, isOpen, saveStatus === 'saving');

  return (
    <>
      <LabeledIconButton
        label={outlineMessages.open}
        shortLabel={outlineMessages.openShort}
        icon={ListTree}
        onPress={() => setIsOpen(true)}
      />
      <OutlineSheet
        isOpen={isOpen}
        status={status}
        onClose={() => setIsOpen(false)}
        onRetry={load}
        onPressLine={line => {
          setIsOpen(false);
          const action = toOutlineAction(line, location);
          if (action.type === 'setStep') {
            router.setParams({ step: action.step });
          } else if (action.type === 'push') {
            router.push(action.href);
          }
        }}
      />
    </>
  );
}
