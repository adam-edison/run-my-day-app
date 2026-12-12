import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { ChoiceDialogProps } from '../routine.domain';

export function ChoiceDialog<Choice extends { id: string }>({
  title,
  emptyMessage,
  listLabel,
  choices,
  toChoiceTitle,
  onChoose,
  onClose,
}: ChoiceDialogProps<Choice>) {
  return (
    <Dialog title={title} isOpen onClose={onClose}>
      {choices.length === 0 ? (
        <ThemedText>{emptyMessage}</ThemedText>
      ) : (
        <ScrollView style={styles.list}>
          <View role="list" aria-label={listLabel} style={styles.items}>
            {choices.map(choice => (
              <Button
                key={choice.id}
                title={toChoiceTitle(choice)}
                onPress={() => onChoose(choice)}
              />
            ))}
          </View>
        </ScrollView>
      )}
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 360 },
  items: { gap: spacing.sm },
});
