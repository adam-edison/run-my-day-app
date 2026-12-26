import { historyKindChoices } from '@run-my-day/core/history-screen';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { HistoryKindFiltersProps } from '../history.domain';

export function HistoryKindFilters({ kind, onChoose }: HistoryKindFiltersProps) {
  const styles = useStyles();

  return (
    <View role="group" aria-label="Show" style={styles.kinds}>
      {historyKindChoices.map(choice => {
        const isChosen = choice.value === kind;
        return (
          <Pressable
            key={choice.value}
            role="button"
            aria-pressed={isChosen}
            style={styles.button}
            onPress={() => onChoose(choice.value)}
          >
            <View style={[styles.kind, isChosen && styles.chosenKind]}>
              <ThemedText numberOfLines={1} style={[styles.label, isChosen && styles.chosenLabel]}>
                {choice.label}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  kinds: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  button: { justifyContent: 'center', height: 44 },
  kind: {
    justifyContent: 'center',
    height: 32,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  chosenKind: { borderColor: colors.foreground },
  label: { fontFamily: fontFamily.medium, fontSize: 13.5 },
  chosenLabel: { fontFamily: fontFamily.semibold },
}));
