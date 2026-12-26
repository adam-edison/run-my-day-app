import { formatEstimate, formatGroupEstimate } from '@run-my-day/core/task';
import { Pressable, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { OutlineRowProps } from '../outline.domain';
import { toOutlineKindText } from '../outline.messages';
import { OutlineKindIcon } from './OutlineKindIcon.component';

export function OutlineRow({ line, onPress }: OutlineRowProps) {
  const styles = useStyles();
  const kindText = toOutlineKindText(line);

  return (
    <Pressable
      role="button"
      aria-label={`${line.name}, ${kindText}`}
      aria-current={line.isHere ? 'location' : undefined}
      style={[
        styles.row,
        { paddingLeft: cardPadding + line.depth * 16 },
        line.isHere && styles.hereRow,
      ]}
      onPress={() => onPress(line)}
    >
      <OutlineKindIcon kind={line.kind} isHere={line.isHere} />
      <View style={styles.nameBlock}>
        <ThemedText numberOfLines={1} style={[styles.name, line.isHere && styles.hereName]}>
          {line.name}
        </ThemedText>
        <ThemedText variant="muted" style={styles.kindText}>
          {kindText}
        </ThemedText>
      </View>
      <ThemedText variant="muted" style={styles.time}>
        {line.kind === 'group'
          ? formatGroupEstimate(line.estimateSeconds)
          : formatEstimate(line.estimateSeconds)}
      </ThemedText>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 42,
    paddingRight: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  hereRow: { backgroundColor: colors.now },
  nameBlock: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.medium, fontSize: 14.5, lineHeight: 18 },
  hereName: { fontFamily: fontFamily.semibold },
  kindText: { fontSize: 12, lineHeight: 14 },
  time: { fontSize: 13, lineHeight: 17 },
}));
