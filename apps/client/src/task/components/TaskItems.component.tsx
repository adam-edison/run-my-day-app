import { Link } from 'expo-router';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem" style={styles.row}>
          <Link
            href={{ pathname: '/tasks/[id]', params: { id: task.id } }}
            role="link"
            style={styles.title}
          >
            {task.title}
          </Link>
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.card,
  },
  title: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
}));
