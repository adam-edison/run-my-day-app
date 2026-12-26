import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import ListFilter from 'lucide-react-native/icons/list-filter';
import { View } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { toFilterCountText } from '../../list-query/list-query.messages';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TaskViewQueryLineProps } from '../task-view.domain';
import { toSortText } from '../task-view.messages';

export function TaskViewQueryLine({
  conditionCount,
  sortCount,
  isManual,
  saveViewProps,
  viewAutosaveProps,
  onOpenSheet,
}: TaskViewQueryLineProps) {
  const styles = useStyles();
  const { statusText, isResetShown, onReset } = viewAutosaveProps;
  const hasQuery = conditionCount > 0 || sortCount > 0;

  if (!hasQuery && !saveViewProps.isEdited && statusText === null) {
    return null;
  }

  return (
    <View style={styles.line}>
      {conditionCount > 0 && (
        <TextButton
          title={toFilterCountText(conditionCount)}
          icon={ListFilter}
          onPress={() => onOpenSheet('filter')}
        />
      )}
      {sortCount > 0 && (
        <TextButton
          title={toSortText(sortCount, isManual)}
          icon={ArrowUpDown}
          onPress={() => onOpenSheet('sort')}
        />
      )}
      <View style={styles.end}>
        {statusText !== null && (
          <ThemedText variant="muted" role="status" style={styles.status}>
            {statusText}
          </ThemedText>
        )}
        {isResetShown && <TextButton title="Reset" onPress={onReset} />}
        {saveViewProps.isEdited && <TextButton title="Save view" onPress={saveViewProps.onOpen} />}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingLeft: 7,
    paddingRight: 5,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  end: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  status: { flexShrink: 1, paddingVertical: 2, fontSize: 13, lineHeight: 16 },
}));
