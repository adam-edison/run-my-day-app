import { toLimitText } from '@run-my-day/core/task-view';
import Timer from 'lucide-react-native/icons/timer';
import { StyleSheet } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { QueryLine } from '../../list-query/components/QueryLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { TaskViewQueryLineProps } from '../task-view.domain';
import { toSortText } from '../task-view.messages';

export function TaskViewQueryLine({
  isManual,
  viewLimitProps,
  saveViewProps,
  viewAutosaveProps,
  ...queryProps
}: TaskViewQueryLineProps) {
  const { statusText, isResetShown, onReset } = viewAutosaveProps;
  const { limit, onOpen } = viewLimitProps;
  const hasQuery = queryProps.conditionCount + queryProps.sortCount > 0 || limit !== null;

  if (!hasQuery && !saveViewProps.isEdited && statusText === null) {
    return null;
  }

  return (
    <QueryLine
      {...queryProps}
      sortText={toSortText(queryProps.sortCount, isManual)}
      otherButtons={
        limit !== null && <TextButton title={toLimitText(limit)} icon={Timer} onPress={onOpen} />
      }
    >
      {statusText !== null && (
        <ThemedText variant="muted" role="status" style={styles.status}>
          {statusText}
        </ThemedText>
      )}
      {isResetShown && <TextButton title="Reset" onPress={onReset} />}
      {saveViewProps.isEdited && <TextButton title="Save view" onPress={saveViewProps.onOpen} />}
    </QueryLine>
  );
}

const styles = StyleSheet.create({
  status: { flexShrink: 1, paddingVertical: 2, fontSize: 13, lineHeight: 16 },
});
