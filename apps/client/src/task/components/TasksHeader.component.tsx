import { StyleSheet, View } from 'react-native';

import { TaskViewList } from '../../task-view/components/TaskViewList.component';
import { spacing } from '../../theme/theme.domain';
import { TASK_VIEW_PANEL_WIDTH, type TasksHeaderProps } from '../task.domain';

export function TasksHeader({ isPhone, viewListProps, children }: TasksHeaderProps) {
  return (
    <View style={isPhone ? undefined : styles.columns}>
      {!isPhone && (
        <View style={styles.panel}>
          <TaskViewList {...viewListProps} />
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  panel: { width: TASK_VIEW_PANEL_WIDTH, paddingTop: spacing.xxl },
});
