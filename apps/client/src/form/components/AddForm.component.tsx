import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { AddFormProps } from '../form.domain';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { FormField } from './FormField.component';
import { SaveStatus } from './SaveStatus.component';

export function AddForm({
  texts,
  value,
  fieldError,
  saveError,
  canAdd,
  isSaving,
  unconfirmedSave,
  autoFocus = false,
  leading,
  fieldProps,
  fieldRef,
  onChangeValue,
  onSubmit,
}: AddFormProps) {
  const colors = useThemeColors();
  const enterProps = useEnterKey(() => {
    if (canAdd && !isSaving) {
      onSubmit();
    }
  });

  return (
    <View role="form" aria-label={texts.formLabel} style={styles.form}>
      <FormField
        {...fieldProps}
        ref={fieldRef}
        label={texts.fieldLabel}
        isLabelShown={false}
        placeholder={texts.placeholder}
        leading={
          leading ?? (
            <Plus
              size={18}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          )
        }
        value={value}
        errorMessage={fieldError}
        onChangeText={onChangeValue}
        editable={canAdd}
        autoFocus={autoFocus}
        aria-busy={isSaving}
        {...enterProps}
        onKeyPress={event => {
          fieldProps?.onKeyPress?.(event);
          enterProps.onKeyPress?.(event);
        }}
      />
      <SaveStatus
        isSaving={isSaving}
        savingMessage={texts.savingMessage}
        saveError={saveError}
        unconfirmedSave={unconfirmedSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
