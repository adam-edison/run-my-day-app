import { View } from 'react-native';

import { OverText } from '../../block/components/OverText.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { oneBlockItemHeight } from '../one-block-items.helpers';
import type { OneBlockHeadingProps } from '../one-block-plan.domain';
import { toSectionLabel } from '../one-block-plan.messages';

export function OneBlockHeading({ section }: OneBlockHeadingProps) {
  const styles = useStyles();
  const { title, time, noteText, overMinutes, isToday } = section;

  return (
    <View
      role="heading"
      aria-level={2}
      aria-label={toSectionLabel(section)}
      style={[styles.heading, isToday && styles.today]}
    >
      <ThemedText numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
        {time}
      </ThemedText>
      {overMinutes > 0 && <OverText minutes={overMinutes} />}
      {noteText !== null && <ThemedText variant="muted">{noteText}</ThemedText>}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: oneBlockItemHeight,
    paddingHorizontal: cardPadding,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.stripe,
  },
  today: { backgroundColor: colors.now },
  title: { fontFamily: fontFamily.semibold },
  time: { flex: 1, minWidth: 0, fontVariant: ['tabular-nums'] },
}));
