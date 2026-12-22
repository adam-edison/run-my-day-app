import { Pressable, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { detailRowLineHeight, detailRowPadding, type DetailRowProps } from '../detail-row.domain';
import { DetailRowContents } from './DetailRowContents.component';

const trailingWidth = 32;

export function DetailRow({
  ref,
  spokenValue,
  errorId,
  trailing,
  isFirst = false,
  isMenuOpen,
  onPress,
  ...contents
}: DetailRowProps) {
  const styles = useStyles();
  const { label, value, arrow, canPress = false } = contents;
  const name = `${label}, ${spokenValue ?? value}`;
  const errorProps = errorId === undefined ? {} : { 'aria-describedby': errorId };
  const trailingSpace = trailing === undefined ? 0 : trailingWidth;
  const row = <DetailRowContents {...contents} trailingSpace={trailingSpace} />;

  return (
    <View style={!isFirst && styles.divided}>
      {onPress === undefined ? (
        <View role="group" aria-label={name}>
          {row}
        </View>
      ) : (
        <Pressable
          ref={ref}
          role="button"
          aria-label={name}
          {...errorProps}
          aria-haspopup={arrow}
          aria-expanded={isMenuOpen}
          disabled={!canPress}
          onPress={onPress}
        >
          {row}
        </Pressable>
      )}
      {trailing !== undefined && <View style={styles.trailing}>{trailing}</View>}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  divided: { borderTopWidth: 1, borderTopColor: colors.border },
  trailing: {
    position: 'absolute',
    top: (detailRowLineHeight + 2 * detailRowPadding - trailingWidth) / 2,
    right: detailRowPadding + spacing.xxl,
  },
}));
