import { formatEstimate, formatGroupEstimate } from '@run-my-day/core/task';
import Repeat from 'lucide-react-native/icons/repeat';
import { Pressable, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { OutlineRowProps } from '../outline.domain';
import { outlineKindLabels } from '../outline.messages';
import { OutlineKindIcon } from './OutlineKindIcon.component';

export function OutlineRow({ line, onPress }: OutlineRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const kindLabel = outlineKindLabels[line.kind];
  return (
    <Pressable
      role="button"
      aria-label={`${line.name}, ${kindLabel}`}
      aria-current={line.isHere ? 'location' : undefined}
      style={[styles.row, { paddingLeft: 7 + line.depth * 16 }, line.isHere && styles.hereRow]}
      onPress={() => onPress(line)}
    >
      <OutlineKindIcon kind={line.kind} isHere={line.isHere} />
      <View style={styles.nameBlock}>
        <ThemedText numberOfLines={2} style={[styles.name, line.isHere && styles.hereName]}>
          {line.name}
        </ThemedText>
        <ThemedText variant="muted" style={styles.kindLabel}>
          {kindLabel}
        </ThemedText>
      </View>
      <View style={styles.meta}>
        {line.loopCount !== null && (
          <View style={styles.loop}>
            <Repeat size={14} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} />
            <ThemedText variant="muted" style={styles.metaText}>
              {`× ${line.loopCount}`}
            </ThemedText>
          </View>
        )}
        <ThemedText variant="muted" style={[styles.metaText, line.isHere && styles.hereName]}>
          {line.kind === 'group'
            ? formatGroupEstimate(line.estimateSeconds)
            : formatEstimate(line.estimateSeconds)}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 42,
    paddingVertical: spacing.xs,
    paddingRight: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  hereRow: { backgroundColor: colors.now },
  nameBlock: { flex: 1, minWidth: 0 },
  name: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  hereName: { color: colors.foreground, fontFamily: fontFamily.semibold },
  kindLabel: { fontSize: fontSize.caption },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  loop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  metaText: { fontSize: fontSize.caption },
}));
