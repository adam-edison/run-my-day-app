import { historyKindChoices, historyRangeChoices } from '@run-my-day/core/history-screen';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { SearchField } from '../../form/components/SearchField.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { HistoryFiltersProps } from '../history.domain';
import { HistoryRangeMenu } from './HistoryRangeMenu.component';

export function HistoryFilters({
  filter,
  onSearch,
  onChooseKind,
  onChooseRange,
}: HistoryFiltersProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const isPhone = useScreenSizeName() === 'phone';
  const [barWidth, setBarWidth] = useState(Number.POSITIVE_INFINITY);
  const [isRangeMenuOpen, setIsRangeMenuOpen] = useState(false);
  const isCompact = isPhone || barWidth < compactBarWidth;
  const rangeLabel = historyRangeChoices.find(choice => choice.value === filter.range)?.label;

  return (
    <View style={styles.bar} onLayout={event => setBarWidth(event.nativeEvent.layout.width)}>
      <SearchField
        label="Search history"
        value={filter.search}
        style={styles.search}
        onChangeText={onSearch}
      />
      <View role="group" aria-label="Show" style={[styles.kinds, isCompact && styles.compactKinds]}>
        {historyKindChoices.map(choice => {
          const isChosen = choice.value === filter.kind;
          return (
            <Pressable
              key={choice.value}
              role="button"
              aria-pressed={isChosen}
              style={[styles.kind, isCompact && styles.compactKind, isChosen && styles.chosenKind]}
              onPress={() => onChooseKind(choice.value)}
            >
              <Text
                style={[styles.kindLabel, isChosen && styles.chosenKindLabel]}
                numberOfLines={1}
              >
                {choice.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        role="button"
        aria-label={`Date range, ${rangeLabel ?? ''}`}
        style={styles.range}
        onPress={() => setIsRangeMenuOpen(true)}
      >
        <Text style={styles.rangeLabel}>{rangeLabel}</Text>
        <ChevronDown
          size={15}
          color={colors.foreground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <HistoryRangeMenu
        isOpen={isRangeMenuOpen}
        range={filter.range}
        onChoose={range => {
          setIsRangeMenuOpen(false);
          onChooseRange(range);
        }}
        onClose={() => setIsRangeMenuOpen(false)}
      />
    </View>
  );
}

const kindHeight = 32;
const compactBarWidth = 400;

const useStyles = themedStyles(colors => ({
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  search: { flexGrow: 1, flexBasis: 220, maxWidth: 360 },
  kinds: {
    flexShrink: 1,
    flexDirection: 'row',
    gap: 2,
    padding: spacing.xs,
    borderRadius: kindHeight / 2 + spacing.xs,
    backgroundColor: colors.accent,
  },
  kind: {
    height: kindHeight,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  compactKinds: { flexBasis: '100%' },
  compactKind: { flexGrow: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
  chosenKind: { backgroundColor: colors.card },
  kindLabel: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  chosenKindLabel: { color: colors.foreground, fontFamily: fontFamily.semibold },
  range: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  rangeLabel: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
