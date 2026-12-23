import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ListTools } from '../../list-query/components/ListTools.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { TaskViewToolsProps } from '../task-view.domain';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { RenameViewDialog } from './RenameViewDialog.component';
import { SaveViewDialog } from './SaveViewDialog.component';

export function TaskViewTools({
  search,
  onSearch,
  conditionCount,
  filterBuilderProps,
  sortListProps,
  saveViewProps,
  viewAutosaveProps,
  renameViewProps,
  deleteViewProps,
}: TaskViewToolsProps) {
  const styles = useStyles();

  return (
    <>
      <ListTools
        searchLabel="Search tasks"
        search={search}
        conditionCount={conditionCount}
        filterBuilderProps={filterBuilderProps}
        sortListProps={sortListProps}
        onSearch={onSearch}
      />
      {saveViewProps.isEdited && (
        <View style={styles.save}>
          <Button title="Save view" onPress={saveViewProps.onOpen} />
        </View>
      )}
      {viewAutosaveProps.statusText !== null && (
        <View style={styles.status}>
          <ThemedText variant="muted" role="status" style={styles.statusText}>
            {viewAutosaveProps.statusText}
          </ThemedText>
          {viewAutosaveProps.isResetShown && (
            <Button title="Reset" onPress={viewAutosaveProps.onReset} />
          )}
        </View>
      )}
      <SaveViewDialog save={saveViewProps} />
      <RenameViewDialog rename={renameViewProps} />
      <DeleteConfirmation title="Delete this view?" {...deleteViewProps} />
    </>
  );
}

const useStyles = themedStyles(() => ({
  save: { alignSelf: 'flex-start' },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statusText: { flexShrink: 1 },
}));
