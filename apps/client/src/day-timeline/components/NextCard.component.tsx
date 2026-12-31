import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { NextCardProps } from '../day-timeline.domain';

export function NextCard({ next }: NextCardProps) {
  const styles = useStyles();
  const { title, time, blockId } = next;
  const contents = (
    <>
      <ThemedText variant="muted" style={styles.label}>
        Next
      </ThemedText>
      <View style={styles.row}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText variant="muted" style={styles.time}>
          {time}
        </ThemedText>
      </View>
    </>
  );

  if (blockId === null) {
    return <View style={styles.card}>{contents}</View>;
  }

  return (
    <RowLink
      pathname="/blocks/[id]"
      id={blockId}
      label={`Next, ${title}, ${time}`}
      isDisabled={false}
      style={styles.card}
    >
      {contents}
    </RowLink>
  );
}

const useStyles = themedStyles(colors => ({
  card: {
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  label: {
    marginBottom: 5,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    lineHeight: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    fontSize: 19,
    lineHeight: 25,
  },
  time: { fontSize: 16 },
}));
