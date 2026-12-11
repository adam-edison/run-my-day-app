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
  saveUnconfirmed,
  onChangeValue,
  onSubmit,
  onRefresh,
}: AddFormProps) {
  const colors = useThemeColors();

  return (
    <View role="form" aria-label={texts.formLabel} style={styles.form}>
      <FormField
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
        aria-busy={isSaving}
        onSubmitEditing={onSubmit}
      />
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          {texts.addingMessage}
        </ThemedText>
      )}
      <FormErrorMessage message={saveError} />
      {saveUnconfirmed && (
        <>
          <FormErrorMessage message={texts.unconfirmedMessage} />
          <Button title={texts.refreshTitle} onPress={onRefresh} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
