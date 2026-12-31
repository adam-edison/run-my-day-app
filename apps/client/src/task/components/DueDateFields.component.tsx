import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { FieldIconButton } from '../../form/components/FieldIconButton.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { cardPadding } from '../../layout/layout.domain';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueDateFieldsProps } from '../due.domain';
import { DueTimeField } from './DueTimeField.component';

export function DueDateFields({
  draft,
  error,
  time,
  hereText,
  canEdit,
  dateRef,
  onChangeDraft,
  onClearDraft,
  onSet,
}: DueDateFieldsProps) {
  const enterProps = useEnterKey(onSet);
  const isPhone = useScreenSizeName() === 'phone';
  const clearButton = (
    <FieldIconButton
      label="Clear the date"
      icon={X}
      isDisabled={!canEdit}
      onPress={() => {
        onClearDraft();
        if (!isPhone) {
          dateRef.current?.focus();
        }
      }}
    />
  );

  return (
    <>
      <View style={styles.row}>
        <View style={styles.cell}>
          <FormField
            ref={dateRef}
            label="Date"
            isLabelShown={false}
            placeholder="YYYY-MM-DD"
            value={draft}
            errorMessage={error}
            isRequired={false}
            editable={canEdit}
            enterKeyHint="done"
            onChangeText={onChangeDraft}
            {...enterProps}
            trailing={draft === '' ? undefined : clearButton}
          />
        </View>
        <View style={styles.cell}>
          <DueTimeField {...time} canEdit={canEdit} onSet={onSet} />
        </View>
      </View>
      {hereText !== '' && (
        <ThemedText variant="muted" style={styles.here}>
          {hereText}
        </ThemedText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: cardPadding,
    paddingBottom: spacing.xs,
  },
  cell: { flex: 1, minWidth: 0 },
  here: { paddingHorizontal: cardPadding, paddingBottom: spacing.xs },
});
