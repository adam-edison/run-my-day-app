import { historyKindChoices, historyRangeChoices } from '@run-my-day/core/history-screen';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Search from 'lucide-react-native/icons/search';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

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
  const [isRangeMenuOpen, setIsRangeMenuOpen] = useState(false);
  const rangeLabel = historyRangeChoices.find(choice => choice.value === filter.range)?.label;

  return (
    <View style={styles.bar}>
      <View style={styles.search}>
        <Search
          size={17}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
        <TextInput
          aria-label="Search history"
          placeholder="Search history"
          placeholderTextColor={colors.mutedForeground}
          value={filter.search}
          style={styles.searchInput}
          onChangeText={onSearch}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kindsScroll}>
        <View role="group" aria-label="Show" style={styles.kinds}>
          {historyKindChoices.map(choice => {
            const isChosen = choice.value === filter.kind;
            return (
              <Pressable
                key={choice.value}
                role="button"
                aria-pressed={isChosen}
                style={[styles.kind, isChosen && styles.chosenKind]}
                onPress={() => onChooseKind(choice.value)}
              >
                <Text style={[styles.kindLabel, isChosen && styles.chosenKindLabel]}>
                  {choice.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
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

const useStyles = themedStyles(colors => ({
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  search: {
    flexGrow: 1,
    flexBasis: 220,
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  kindsScroll: { flexGrow: 0 },
  kinds: {
    flexDirection: 'row',
    gap: 2,
    padding: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  kind: {
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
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
