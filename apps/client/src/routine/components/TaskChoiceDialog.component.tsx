import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskChoiceDialogProps } from '../routine.domain';

export function TaskChoiceDialog({ tasks, onChoose, onClose }: TaskChoiceDialogProps) {
  return (
    <Dialog title="Add a task" isOpen onClose={onClose}>
      {tasks.length === 0 ? (
        <ThemedText>You have no tasks yet. Add tasks on the task list first.</ThemedText>
      ) : (
        <ScrollView style={styles.list}>
          <View role="list" aria-label="Your tasks" style={styles.items}>
            {tasks.map(task => (
              <Button key={task.id} title={task.title} onPress={() => onChoose(task)} />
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
