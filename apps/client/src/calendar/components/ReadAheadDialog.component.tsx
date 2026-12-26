import { MAX_DAYS_AHEAD, MIN_DAYS_AHEAD } from '@run-my-day/core/calendar';
import type { ReadAheadProblem } from '@run-my-day/core/calendar-screen';
import { type ComponentRef, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { ReadAheadDialogProps } from '../calendar.domain';

const problemMessages: Record<ReadAheadProblem, string> = {
  outOfRange: `Use a number from ${MIN_DAYS_AHEAD} to ${MAX_DAYS_AHEAD}.`,
  saveFailed: 'The number of days was not saved. Try again.',
};

export function ReadAheadDialog({
  draft,
  isOpen,
  isSaving,
  onChange,
  onClose,
  onSave,
}: ReadAheadDialogProps) {
  const styles = useStyles();
  const enterProps = useEnterKey(onSave);
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const errorMessage = draft.problem === null ? null : problemMessages[draft.problem];

  return (
    <Dialog
      title="Read ahead"
      isOpen={isOpen}
      isDismissible={!isSaving}
      onShow={() => fieldRef.current?.focus()}
      onClose={onClose}
    >
      <View style={styles.row}>
        <View style={styles.field}>
          <FormField
            ref={fieldRef}
            label="Number of days"
            isLabelShown={false}
            value={draft.text}
            errorMessage={errorMessage}
            keyboardType="number-pad"
            enterKeyHint="done"
            readOnly={isSaving}
            valueStyle={styles.number}
            onChangeText={onChange}
            {...enterProps}
          />
        </View>
        <ThemedText variant="muted" style={styles.unit}>
          days
        </ThemedText>
      </View>
      <SubmitButton title="Save" busyTitle="Saving…" isBusy={isSaving} onPress={onSave} />
    </Dialog>
  );
}

const useStyles = themedStyles((_colors, sizes) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  field: { flex: 1 },
  number: { textAlign: 'center', fontFamily: fontFamily.semibold, fontSize: 19 },
  unit: { fontSize: 16, lineHeight: sizes.inputHeight },
}));
