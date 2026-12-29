import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import ListFilter from 'lucide-react-native/icons/list-filter';
import { View } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { QueryLineProps } from '../list-query.domain';
import { toFilterCountText, toSortCountText } from '../list-query.messages';

export function QueryLine({
  conditionCount,
  sortCount,
  sortText = toSortCountText(sortCount),
  otherButtons,
  onOpenSheet,
  children,
}: QueryLineProps) {
  const styles = useStyles();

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
        <TextButton title={sortText} icon={ArrowUpDown} onPress={() => onOpenSheet('sort')} />
      )}
      {otherButtons}
      <View style={styles.end}>{children}</View>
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
}));
