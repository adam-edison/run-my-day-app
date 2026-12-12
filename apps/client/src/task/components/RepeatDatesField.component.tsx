import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatPartProps } from '../task.domain';
import { REPEAT_DATES_DESCRIPTION } from '../task.messages';

export function RepeatDatesField({
  repeat,
  repeatError,
  canEdit,
  onChangeRepeat,
  onSave,
}: RepeatPartProps) {
  const saveOnShortcut = useSaveShortcut(onSave);

  return (
    <View style={styles.section}>
      <FormField
        label="Repeat dates"
        placeholder="YYYY-MM-DD, YYYY-MM-DD"
        value={repeat.dates}
        errorMessage={repeatError}
        editable={canEdit}
        onChangeText={dates => onChangeRepeat({ ...repeat, dates })}
        onKeyPress={saveOnShortcut}
      />
      <ThemedText variant="muted">{REPEAT_DATES_DESCRIPTION}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
