import Plus from 'lucide-react-native/icons/plus';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { SaveStatus } from '../../form/components/SaveStatus.component';
import { inputPaddingHorizontal } from '../../form/form.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { AddEntryFormProps } from '../routine.domain';
import { ADD_ENTRY_OPENER_TEXT, ADD_ENTRY_TEXTS, toAddOpenerLabel } from '../routine.messages';
import { AddEntryPicker } from './AddEntryPicker.component';

export function AddEntryForm({
  isPickerOpen,
  onOpenPicker,
  onClosePicker,
  ...picker
}: AddEntryFormProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { title, saveError, canAdd, isAdding } = picker;
  const isBlank = title.trim() === '';
  const openerRef = useRef<ComponentRef<typeof Pressable>>(null);
  const wasPickerOpen = useRef(isPickerOpen);

  useEffect(() => {
    if (wasPickerOpen.current && !isPickerOpen) {
      openerRef.current?.focus();
    }

    wasPickerOpen.current = isPickerOpen;
  }, [isPickerOpen]);

  return (
    <View style={styles.form}>
      <Pressable
        ref={openerRef}
        role="button"
        aria-label={toAddOpenerLabel(title)}
        disabled={!canAdd}
        style={styles.opener}
        onPress={onOpenPicker}
      >
        <Plus size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
        <ThemedText
          numberOfLines={1}
          variant={isBlank ? 'muted' : undefined}
          style={styles.openerText}
        >
          {isBlank ? ADD_ENTRY_OPENER_TEXT : title}
        </ThemedText>
      </Pressable>
      {!isPickerOpen && (
        <SaveStatus
          isSaving={isAdding}
          savingMessage={ADD_ENTRY_TEXTS.savingMessage}
          saveError={saveError}
          unconfirmedSave={null}
        />
      )}
      {isPickerOpen && <AddEntryPicker {...picker} onClose={onClosePicker} />}
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  form: { gap: spacing.md },
  opener: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: sizes.inputHeight,
    paddingHorizontal: inputPaddingHorizontal,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  openerText: { flex: 1, fontSize: fontSize.body },
}));
