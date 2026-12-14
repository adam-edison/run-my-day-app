import { useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { ChoiceFieldProps, ChoiceRowInput } from '../form.domain';
import { ChoiceButton } from './ChoiceButton.component';
import { ChoiceDialog } from './ChoiceDialog.component';
import { ChoiceLabel } from './ChoiceLabel.component';
import { FormErrorMessage } from './FormErrorMessage.component';

export function ChoiceField({
  label,
  description,
  isLabelShown = true,
  isCompact = false,
  choices,
  selectedValue,
  emptyLabel,
  errorMessage = null,
  disabled,
  clearLabel,
  onChoose,
  onClear,
}: ChoiceFieldProps) {
  const styles = useStyles();
  const [isOpen, setIsOpen] = useState(false);
  const selected = choices.find(choice => choice.value === selectedValue);

  return (
    <View style={styles.field}>
      <View style={toRowStyle(styles, { isLabelShown, isCompact })}>
        <ChoiceLabel
          label={label}
          description={isCompact ? undefined : description}
          isShown={isLabelShown}
        />
        <ChoiceButton
          label={label}
          valueLabel={selected?.label ?? emptyLabel}
          isBare={!isLabelShown}
          disabled={disabled}
          clearLabel={clearLabel}
          onPress={() => setIsOpen(true)}
          onClear={onClear}
        />
      </View>
      <FormErrorMessage message={errorMessage} />
      <ChoiceDialog
        label={label}
        description={isCompact ? description : undefined}
        choices={choices}
        selectedValue={selectedValue}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onChoose={onChoose}
      />
    </View>
  );
}

function toRowStyle(
  styles: ReturnType<typeof useStyles>,
  { isLabelShown, isCompact }: ChoiceRowInput
): StyleProp<ViewStyle> {
  return [isLabelShown ? styles.row : styles.bareRow, isCompact && styles.compactRow];
}

const useStyles = themedStyles(() => ({
  field: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    columnGap: spacing.xxl,
    paddingVertical: spacing.lg,
  },
  bareRow: { flexDirection: 'row' },
  compactRow: { paddingVertical: 0 },
}));
