import { Pressable, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunOutlineRowProps } from '../routine-run.domain';
import { RunOutlineRowContents } from './RunOutlineRowContents.component';

const DEPTH_WIDTH = 15;

export function RunOutlineRow({ line, index, timeText, onPress, onLayoutTop }: RunOutlineRowProps) {
  const styles = useStyles();
  const isCurrent = line.phase === 'current';
  const isPressable = line.fold === 'open' || line.fold === 'closed';
  const rowStyle = [styles.row, { paddingLeft: cardPadding + line.depth * DEPTH_WIDTH }];
  const contents = <RunOutlineRowContents line={line} timeText={timeText} />;

  return (
    <View
      role="listitem"
      aria-current={isCurrent ? 'step' : undefined}
      style={[index % 2 === 1 && styles.stripedRow, isCurrent && styles.currentRow]}
      onLayout={event => onLayoutTop?.(event.nativeEvent.layout.y)}
    >
      {isPressable ? (
        <Pressable
          role="button"
          aria-expanded={line.fold === 'open'}
          style={rowStyle}
          onPress={onPress}
        >
          {contents}
        </Pressable>
      ) : (
        <View style={rowStyle}>{contents}</View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 33,
    paddingVertical: 2,
    paddingRight: cardPadding,
  },
  stripedRow: { backgroundColor: colors.stripe },
  currentRow: { backgroundColor: colors.now },
}));
