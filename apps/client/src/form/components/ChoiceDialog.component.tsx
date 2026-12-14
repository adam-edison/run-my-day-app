import { Pressable, ScrollView, Text } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ChoiceDialogProps } from '../form.domain';

export function ChoiceDialog({
  label,
  description,
  choices,
  selectedValue,
  isOpen,
  onClose,
  onChoose,
}: ChoiceDialogProps) {
  const styles = useStyles();

  return (
    <Dialog title={label} isOpen={isOpen} isDismissible onClose={onClose}>
      {description !== undefined && <ThemedText variant="muted">{description}</ThemedText>}
      <ScrollView role="radiogroup" aria-label={label} style={styles.choices}>
        {choices.map(choice => (
          <Pressable
            key={choice.value}
            role="radio"
            aria-checked={choice.value === selectedValue}
            style={[styles.choice, choice.value === selectedValue && styles.selectedChoice]}
            onPress={() => {
              onClose();
              onChoose(choice.value);
            }}
          >
            <Text style={styles.choiceText}>{choice.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Dialog>
  );
}

const useStyles = themedStyles(colors => ({
  choices: { maxHeight: 360 },
  choice: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.row,
  },
  selectedChoice: { backgroundColor: colors.background },
  choiceText: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
