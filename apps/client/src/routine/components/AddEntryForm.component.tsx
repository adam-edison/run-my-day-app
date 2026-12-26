import { type ComponentRef, useEffect, useRef } from 'react';
import type { Pressable } from 'react-native';
import { View } from 'react-native';

import { SaveStatus } from '../../form/components/SaveStatus.component';
import { AddRow } from '../../layout/components/AddRow.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { AddEntryFormProps } from '../routine.domain';
import { ADD_ENTRY_TEXTS, toAddOpenerLabel } from '../routine.messages';
import { AddEntryPicker } from './AddEntryPicker.component';

export function AddEntryForm({
  isPickerOpen,
  onOpenPicker,
  onClosePicker,
  ...picker
}: AddEntryFormProps) {
  const styles = useStyles();
  const { title, saveError, canAdd, isAdding } = picker;
  const openerRef = useRef<ComponentRef<typeof Pressable>>(null);
  const wasPickerOpen = useRef(isPickerOpen);
  const hasStatus = !isPickerOpen && (isAdding || saveError !== null);

  useEffect(() => {
    if (wasPickerOpen.current && !isPickerOpen) {
      openerRef.current?.focus();
    }

    wasPickerOpen.current = isPickerOpen;
  }, [isPickerOpen]);

  return (
    <View>
      <AddRow
        ref={openerRef}
        label={toAddOpenerLabel(title)}
        opens="dialog"
        isOpen={isPickerOpen}
        isDisabled={!canAdd}
        onPress={onOpenPicker}
      />
      {hasStatus && (
        <View style={styles.status}>
          <SaveStatus
            isSaving={isAdding}
            savingMessage={ADD_ENTRY_TEXTS.savingMessage}
            saveError={saveError}
            unconfirmedSave={null}
          />
        </View>
      )}
      {isPickerOpen && <AddEntryPicker {...picker} onClose={onClosePicker} />}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  status: { gap: 5, paddingVertical: 9, paddingHorizontal: cardPadding },
}));
