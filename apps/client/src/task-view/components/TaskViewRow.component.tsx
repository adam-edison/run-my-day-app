import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { TaskViewRowProps } from '../task-view.domain';
import { TaskViewRowMenu } from './TaskViewRowMenu.component';

export function TaskViewRow({
  name,
  count,
  isChosen,
  isFocusReturned = false,
  onPress,
  onRename,
  onDelete,
  onFocusReturned = () => undefined,
}: TaskViewRowProps) {
  const styles = useStyles();

  return (
    <View style={[styles.row, isChosen && styles.chosenRow]}>
      <Pressable
        role="button"
        aria-label={name}
        aria-pressed={isChosen}
        style={styles.choice}
        onPress={onPress}
      >
        <Text numberOfLines={1} style={[styles.name, isChosen && styles.chosenName]}>
          {name}
        </Text>
        <Text style={styles.count}>{count}</Text>
      </Pressable>
      {onRename !== undefined && onDelete !== undefined && (
        <TaskViewRowMenu
          name={name}
          isFocusReturned={isFocusReturned}
          onRename={onRename}
          onDelete={onDelete}
          onFocusReturned={onFocusReturned}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 46, paddingRight: 5 },
  chosenRow: { backgroundColor: colors.stripe },
  choice: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 8,
    paddingLeft: 15,
    paddingRight: 10,
  },
  name: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  chosenName: { fontFamily: fontFamily.semibold },
  count: { color: colors.mutedForeground, fontFamily: fontFamily.regular, fontSize: 13.5 },
}));
