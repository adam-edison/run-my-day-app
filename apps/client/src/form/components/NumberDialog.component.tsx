import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { type ComponentRef, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { NumberDialogProps } from '../number-dialog.domain';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { FormField } from './FormField.component';
import { IconButton } from './IconButton.component';
import { SubmitButton } from './SubmitButton.component';

export function NumberDialog({
  title,
  fieldLabel,
  unit,
  text,
  errorMessage,
  isOpen,
  isSaving = false,
  hasDecimals = false,
  note,
  stepButtons,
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
        {stepButtons !== undefined && (
          <IconButton
            isInBar
            icon={Minus}
            label={stepButtons.lessLabel}
            onPress={stepButtons.onLess}
          />
        )}
        <View style={styles.field}>
          <FormField
            ref={fieldRef}
            label={fieldLabel}
            isLabelShown={false}
            value={text}
            errorMessage={errorMessage}
            keyboardType={hasDecimals ? 'decimal-pad' : 'number-pad'}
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
        {stepButtons !== undefined && (
          <IconButton
            isInBar
            icon={Plus}
            label={stepButtons.moreLabel}
            onPress={stepButtons.onMore}
          />
        )}
      </View>
      {note !== undefined && (
        <ThemedText variant="muted" style={styles.note}>
          {note}
        </ThemedText>
      )}
      <SubmitButton title="Save" busyTitle="Saving…" isBusy={isSaving} onPress={onSave} />
    </Dialog>
  );
}

const useStyles = themedStyles((_colors, sizes) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  field: { flex: 1 },
  number: { textAlign: 'center', fontFamily: fontFamily.semibold, fontSize: 19 },
  unit: { fontSize: 16, lineHeight: sizes.inputHeight },
  note: { fontSize: fontSize.label, lineHeight: 20 },
}));
