import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { TaskLoadFailure } from '../../task/components/TaskLoadFailure.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { InboxListProps } from '../inbox-review.domain';
import { EMPTY_INBOX_TEXT } from '../inbox-review.messages';
import { DuplicateDialog } from './DuplicateDialog.component';
import { InboxRow } from './InboxRow.component';
import { SnoozeDialog } from './SnoozeDialog.component';

export function InboxList({
  view,
  tasks,
  allTasks,
  reviewingId,
  problem,
  isRefreshShown,
  snoozeChoices,
  calendarSettings,
  onReview,
  onSnoozeAt,
  onRetry,
}: InboxListProps) {
  const [snoozedId, setSnoozedId] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);

  if (view === 'loading') {
    return <ThemedText aria-live="polite">Loading your tasks…</ThemedText>;
  }

  if (view === 'loadFailed') {
    return <TaskLoadFailure onRetry={onRetry} />;
  }

  return (
    <View style={styles.inbox}>
      <FormErrorMessage message={problem} />
      {isRefreshShown && <Button title="Refresh tasks" onPress={onRetry} />}
      {view === 'empty' ? (
        <ThemedText aria-live="polite">{EMPTY_INBOX_TEXT}</ThemedText>
      ) : (
        <View role="list" aria-label="Inbox tasks" style={styles.list}>
          {tasks.map(task => (
            <View key={task.id} role="listitem">
              <InboxRow
                task={task}
                isReviewing={reviewingId !== null}
                onAccept={() => onReview(task.id, { action: 'accept' })}
                onDecline={() => onReview(task.id, { action: 'decline' })}
                onMarkDuplicate={() => setDuplicateId(task.id)}
                onSnooze={() => setSnoozedId(task.id)}
              />
            </View>
          ))}
        </View>
      )}
      <SnoozeDialog
        isOpen={snoozedId !== null}
        choices={snoozeChoices}
        calendarSettings={calendarSettings}
        onChoose={choice => {
          setSnoozedId(null);
          if (snoozedId !== null) {
            onReview(snoozedId, { action: 'snooze', snoozedUntil: choice.until });
          }
        }}
        onPickDate={(date, time) => {
          setSnoozedId(null);
          if (snoozedId !== null) {
            onSnoozeAt(snoozedId, date, time);
          }
        }}
        onClose={() => setSnoozedId(null)}
      />
      <DuplicateDialog
        isOpen={duplicateId !== null}
        reviewedId={duplicateId ?? ''}
        tasks={allTasks}
        onChoose={existingId => {
          setDuplicateId(null);
          if (duplicateId !== null) {
            onReview(duplicateId, { action: 'markDuplicate', duplicateOfTaskId: existingId });
          }
        }}
        onClose={() => setDuplicateId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inbox: { gap: spacing.sm },
  list: { gap: spacing.sm },
});
