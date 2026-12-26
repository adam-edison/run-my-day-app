import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { type ComponentRef, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { TaskViewLineProps } from '../task-view.domain';
import { TaskListMenu } from './TaskListMenu.component';
import { TaskViewTitle } from './TaskViewTitle.component';

export function TaskViewLine({
  chosenName,
  count,
  viewListProps,
  search,
  onSearch,
  ...menuProps
}: TaskViewLineProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isSearching, setIsSearching] = useState(search !== '');
  const isFocusWanted = useRef(false);

  if (isSearching) {
    return (
      <View style={styles.line}>
        <Search
          size={17}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
        <TextInput
          aria-label="Search tasks"
          placeholder="Search tasks"
          placeholderTextColor={colors.mutedForeground}
          autoFocus
          value={search}
          style={styles.search}
          onChangeText={onSearch}
        />
        <IconButton
          label="Close search"
          icon={X}
          isInBar
          onPress={() => {
            isFocusWanted.current = true;
            onSearch('');
            setIsSearching(false);
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.line}>
      <TaskViewTitle {...viewListProps} chosenName={chosenName} count={count} />
      <IconButton
        ref={button => focusWhenWanted(button, isFocusWanted)}
        label="Search tasks"
        icon={Search}
        isInBar
        onPress={() => setIsSearching(true)}
      />
      <TaskListMenu {...menuProps} />
    </View>
  );
}

function focusWhenWanted(
  button: ComponentRef<typeof View> | ViewElement | null,
  isFocusWanted: { current: boolean }
): void {
  if (button !== null && isFocusWanted.current) {
    isFocusWanted.current = false;
    button.focus();
  }
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingLeft: 15,
    paddingRight: 3,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  search: {
    flex: 1,
    minWidth: 0,
    height: 36,
    paddingHorizontal: 9,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
}));
