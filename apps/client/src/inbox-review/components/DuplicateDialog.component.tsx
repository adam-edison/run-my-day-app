import { toDuplicateChoices } from '@run-my-day/core/inbox-review';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { SearchField } from '../../form/components/SearchField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DuplicateDialogProps } from '../inbox-review.domain';

export function DuplicateDialog({
  isOpen,
  reviewedId,
  tasks,
  onChoose,
  onClose,
}: DuplicateDialogProps) {
  const [find, setFind] = useState('');
  const choices = toDuplicateChoices(tasks, reviewedId, find);
  return (
    <Dialog
      title="Mark as duplicate"
      isOpen={isOpen}
      isDismissible
      onClose={() => {
        setFind('');
        onClose();
      }}
    >
      <View style={styles.body}>
        <ThemedText variant="muted">Choose the existing task that this task repeats.</ThemedText>
        <SearchField label="Find a task" value={find} onChangeText={setFind} />
        <View role="list" aria-label="Existing tasks" style={styles.choices}>
          {choices.length === 0 && (
            <ThemedText variant="muted">
              {find.trim() === ''
                ? 'There is no other open task.'
                : `No task matches "${find.trim()}".`}
            </ThemedText>
          )}
          {choices.map(task => (
            <View key={task.id} role="listitem">
              <Button
                title={task.title}
                onPress={() => {
                  setFind('');
                  onChoose(task.id);
                }}
              />
            </View>
          ))}
        </View>
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  choices: { gap: spacing.sm },
});
