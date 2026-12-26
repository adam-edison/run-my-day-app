import { historyKindChoices, historyRangeChoices } from '@run-my-day/core/history-screen';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { SearchField } from '../../form/components/SearchField.component';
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
      <SearchField label="Search history" value={filter.search} onChangeText={onSearch} />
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

const useStyles = themedStyles(colors => ({
  bar: { gap: spacing.md },
  kinds: { flexDirection: 'row', gap: 6 },
  kind: {
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
  },
  chosenKind: { borderColor: colors.foreground },
  kindLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
  chosenKindLabel: { fontFamily: fontFamily.semibold },
  range: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  rangeLabel: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
