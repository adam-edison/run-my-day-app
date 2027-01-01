import { Pressable, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { detailRowTrailingWidth, type DetailRowProps } from '../detail-row.domain';
import { DetailRowContents } from './DetailRowContents.component';

export function DetailRow({
  ref,
  spokenValue,
  errorId,
  trailing,
  isMenuOpen,
  onPress,
  ...contents
}: DetailRowProps) {
  const styles = useStyles();
  const { label, value, note, arrow, canPress = false } = contents;
  const name = [label, spokenValue ?? value, note].filter(Boolean).join(', ');
  const errorProps = errorId === undefined ? {} : { 'aria-describedby': errorId };
  const row = <DetailRowContents {...contents} hasTrailing={trailing !== undefined} />;

  return (
    <View style={styles.row}>
      {onPress === undefined || !canPress ? (
        <View role="group" aria-label={name}>
          {row}
        </View>
      ) : (
        <Pressable
          ref={ref}
          role="button"
          aria-label={name}
          {...errorProps}
          aria-haspopup={arrow === 'page' ? undefined : arrow}
          aria-expanded={isMenuOpen}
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
  row: { borderBottomWidth: 1, borderColor: colors.border },
  trailing: {
    position: 'absolute',
    top: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    width: detailRowTrailingWidth,
  },
}));
