import { type ComponentRef, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { NumberDialogProps } from '../form.domain';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { FormField } from './FormField.component';
import { SubmitButton } from './SubmitButton.component';

export function NumberDialog({
  title,
  fieldLabel,
  unit,
  text,
  errorMessage,
  isOpen,
  isSaving = false,
  onChange,
  onClose,
  onSave,
}: NumberDialogProps) {
  const styles = useStyles();
  const enterProps = useEnterKey(onSave);
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <Dialog
      title={title}
      isOpen={isOpen}
      isDismissible={!isSaving}
      onShow={() => fieldRef.current?.focus()}
      onClose={onClose}
    >
      <View style={styles.row}>
        <View style={styles.field}>
          <FormField
            ref={fieldRef}
            label={fieldLabel}
            isLabelShown={false}
            value={text}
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
          {unit}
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
