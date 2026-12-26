import X from 'lucide-react-native/icons/x';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import type { QuickAddNameFieldProps } from '../quick-add.domain';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import { FormField } from './FormField.component';
import { IconButton } from './IconButton.component';

export function QuickAddNameField({
  isShown,
  label,
  placeholder,
  value,
  errorMessage,
  isSaving,
  onChangeText,
  onClear,
  onAdd,
}: QuickAddNameFieldProps) {
  const enterProps = useEnterKey(() => {
    if (!isSaving) {
      onAdd();
    }
  });
  const fieldRef = useFocusAfterSave(isSaving);

  useEffect(() => {
    if (isShown) {
      fieldRef.current?.focus();
    }
  }, [isShown, fieldRef]);

  return (
    <FormField
      ref={fieldRef}
      label={label}
      isLabelShown={false}
      placeholder={placeholder}
      value={value}
      errorMessage={errorMessage}
      valueStyle={styles.name}
      trailing={
        isSaving ? undefined : (
          <IconButton
            label="Clear"
            icon={X}
            onPress={() => {
              onClear();
              fieldRef.current?.focus();
            }}
          />
        )
      }
      onChangeText={onChangeText}
      editable={!isSaving}
      autoFocus
      aria-busy={isSaving}
      {...enterProps}
    />
  );
}

const styles = StyleSheet.create({
  name: { height: 46, fontSize: 16 },
});
