import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import ListFilter from 'lucide-react-native/icons/list-filter';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { SearchField } from '../../form/components/SearchField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { TaskViewToolsProps } from '../task-view.domain';
import { toFilterCountLabel, toSortCountLabel } from '../task-view.messages';
import { FilterBuilder } from './FilterBuilder.component';
import { PanelToggle } from './PanelToggle.component';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { RenameViewDialog } from './RenameViewDialog.component';
import { SaveViewDialog } from './SaveViewDialog.component';
import { SortList } from './SortList.component';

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
  const colors = useThemeColors();
  const [openPanel, setOpenPanel] = useState<'filter' | 'sort' | null>(null);
  const sortCount = sortListProps.sorts.length;
  const iconProps = { size: 16, color: colors.foreground, strokeWidth: iconStrokeWidth };

  return (
    <>
      <View style={styles.toolbar}>
        <SearchField
          label="Search tasks"
          value={search}
          style={styles.search}
          onChangeText={onSearch}
        />
        <PanelToggle
          label="Filter"
          accessibleLabel={toFilterCountLabel(conditionCount)}
          icon={<ListFilter {...iconProps} aria-hidden />}
          count={conditionCount}
          isOpen={openPanel === 'filter'}
          onToggle={() => setOpenPanel(openPanel === 'filter' ? null : 'filter')}
        />
        <PanelToggle
          label="Sort"
          accessibleLabel={toSortCountLabel(sortCount)}
          icon={<ArrowUpDown {...iconProps} aria-hidden />}
          count={sortCount}
          isOpen={openPanel === 'sort'}
          onToggle={() => setOpenPanel(openPanel === 'sort' ? null : 'sort')}
        />
      </View>
      {openPanel === 'filter' && <FilterBuilder {...filterBuilderProps} />}
      {openPanel === 'sort' && <SortList {...sortListProps} />}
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
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  search: { flex: 1, minWidth: 0 },
  save: { alignSelf: 'flex-start' },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statusText: { flexShrink: 1 },
}));
