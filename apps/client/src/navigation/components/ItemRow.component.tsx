import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { ItemRowProps } from '../navigation.domain';
import { RowLink } from './RowLink.component';

export function ItemRow({
  name,
  text,
  textStyle,
  badge,
  isStriped = false,
  isHighlighted = false,
  style,
  children,
  ...link
}: ItemRowProps) {
  const styles = useStyles();
  const stripe = isStriped && styles.striped;
  const rowStyle = [styles.row, stripe, style, isHighlighted && styles.highlighted];

  return (
    <View role="listitem" style={rowStyle}>
      <RowLink {...link} isDisabled={false} style={styles.link}>
        <ThemedText numberOfLines={2} style={styles.name}>
          {name}
        </ThemedText>
        {badge ?? (
          <ThemedText variant="muted" numberOfLines={1} style={[styles.text, textStyle]}>
            {text}
          </ThemedText>
        )}
      </RowLink>
      {children}
      {isHighlighted && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.outline]} />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  striped: { backgroundColor: colors.stripe },
  highlighted: { backgroundColor: colors.now },
  outline: { borderWidth: 2, borderColor: colors.primary },
  link: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingRight: 10,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  text: { flexShrink: 0, paddingLeft: 10, fontSize: 13.5, lineHeight: 18 },
}));
