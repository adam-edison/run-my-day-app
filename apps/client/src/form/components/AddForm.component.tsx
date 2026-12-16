import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { AddFormProps } from '../form.domain';
import { Button } from './Button.component';
import { FormErrorMessage } from './FormErrorMessage.component';
import { FormField } from './FormField.component';

export function AddForm({
  texts,
  value,
  fieldError,
  saveError,
  canAdd,
  isSaving,
  unconfirmedSave,
  autoFocus = false,
  fieldProps,
  onChangeValue,
  onSubmit,
}: AddFormProps) {
  const colors = useThemeColors();

  return (
    <View role="form" aria-label={texts.formLabel} style={styles.form}>
      <FormField
        {...fieldProps}
        label={texts.fieldLabel}
        isLabelShown={false}
        placeholder={texts.placeholder}
        leading={
          <Plus
            size={18}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        }
        value={value}
        errorMessage={fieldError}
        onChangeText={onChangeValue}
        editable={canAdd}
        autoFocus={autoFocus}
        aria-busy={isSaving}
        onSubmitEditing={onSubmit}
      />
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          {texts.savingMessage}
        </ThemedText>
      )}
      <FormErrorMessage message={saveError} />
      {unconfirmedSave !== null && (
        <>
          <FormErrorMessage message={unconfirmedSave.message} />
          <Button title={unconfirmedSave.actionTitle} onPress={unconfirmedSave.onAction} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
