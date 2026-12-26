import { StyleSheet } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { QueryLine } from '../../list-query/components/QueryLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { TaskViewQueryLineProps } from '../task-view.domain';
import { toSortText } from '../task-view.messages';

export function TaskViewQueryLine({
  isManual,
  saveViewProps,
  viewAutosaveProps,
  ...queryProps
}: TaskViewQueryLineProps) {
  const { statusText, isResetShown, onReset } = viewAutosaveProps;
  const hasQuery = queryProps.conditionCount > 0 || queryProps.sortCount > 0;

  if (!hasQuery && !saveViewProps.isEdited && statusText === null) {
    return null;
  }

  return (
    <QueryLine {...queryProps} sortText={toSortText(queryProps.sortCount, isManual)}>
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
