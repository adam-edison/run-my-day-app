import Layers from 'lucide-react-native/icons/layers';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Timer from 'lucide-react-native/icons/timer';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { AddKindTabsProps } from '../step-adder.domain';

const kindTabs = {
  step: { label: 'Step', icon: Timer },
  group: { label: 'Step group', icon: Layers },
  task: { label: 'Task', icon: SquareCheck },
};

export function AddKindTabs({ kinds, kind, onChooseKind }: AddKindTabsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="tablist" aria-label="What to add" style={styles.tabs}>
      {kinds.map(tabKind => {
        const { label, icon: Icon } = kindTabs[tabKind];
        const isChosen = tabKind === kind;

        return (
          <Pressable
            key={tabKind}
            role="tab"
            aria-selected={isChosen}
            style={[styles.tab, isChosen && styles.chosenTab]}
            onPress={() => onChooseKind(tabKind)}
          >
            <Icon
              size={17}
              color={isChosen ? colors.foreground : colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
            <Text style={[styles.label, isChosen && styles.chosenLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
  },
  chosenTab: { borderColor: colors.foreground },
  label: { color: colors.mutedForeground, fontFamily: fontFamily.medium, fontSize: 14.5 },
  chosenLabel: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
