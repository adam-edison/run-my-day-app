import { type ComponentRef, useEffect, useRef, useState } from 'react';
import type { TextInput, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FullPage } from '../../layout/components/FullPage.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import type { DueDialogProps } from '../due.domain';
import { DueForm } from './DueForm.component';
import { RepeatCustomPage } from './RepeatCustomPage.component';

export function DueDialog({
  canEdit,
  custom,
  setPresses,
  focusedPart = 'date',
  onDismiss,
  ...form
}: DueDialogProps) {
  const dateRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timeZoneRef = useRef<ComponentRef<typeof View>>(null);
  const repeatRef = useRef<ComponentRef<typeof View>>(null);
  const missedRef = useRef<ComponentRef<typeof View>>(null);
  const endsRef = useRef<ComponentRef<typeof View>>(null);
  const isPhone = useScreenSizeName() === 'phone';
  const isCustomOpen = custom !== null;
  const wasCustomOpen = useRef(isCustomOpen);
  const [isShown, setIsShown] = useState(false);
  const { error, time, repeatEnds, onSet } = form;

  useEffect(() => {
    if (wasCustomOpen.current && !isCustomOpen) {
      repeatRef.current?.focus();
    }

    wasCustomOpen.current = isCustomOpen;
  }, [isCustomOpen]);

  useEffect(() => {
    const rowRefs = {
      timeZone: timeZoneRef,
      repeat: repeatRef,
      missed: missedRef,
      ends: endsRef,
    };

    if (focusedPart !== 'date') {
      rowRefs[focusedPart].current?.focus();
    } else if (!isPhone) {
      dateRef.current?.focus();
    }
  }, [isPhone, focusedPart, isShown]);

  return (
    <FullPage
      label="Choose the due date"
      title={isCustomOpen ? 'Custom repeat' : 'Due'}
      isOpen
      scrollRequest={{
        edge: toErrorEdge(error ?? time.error, repeatEnds?.error),
        count: setPresses,
      }}
      footer={
        <Button
          title={isCustomOpen ? 'Set repeat' : 'Set date'}
          variant="primary"
          disabled={!canEdit}
          onPress={custom?.onSet ?? onSet}
        />
      }
      onBack={custom?.onBack}
      onShow={() => setIsShown(true)}
      onClose={onDismiss}
    >
      {custom === null ? (
        <DueForm
          {...form}
          canEdit={canEdit}
          dateRef={dateRef}
          timeZoneRef={timeZoneRef}
          repeatRef={repeatRef}
          missedRef={missedRef}
          endsRef={endsRef}
        />
      ) : (
        <RepeatCustomPage {...custom} canEdit={canEdit} />
      )}
    </FullPage>
  );
}

function toErrorEdge(topError: string | null, endsError: string | null | undefined) {
  if (endsError !== null && endsError !== undefined) {
    return 'end';
  }

  return topError === null ? null : 'start';
}
