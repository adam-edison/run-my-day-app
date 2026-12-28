import CalendarClock from 'lucide-react-native/icons/calendar-clock';
import Layers from 'lucide-react-native/icons/layers';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Timer from 'lucide-react-native/icons/timer';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { CaptureKindTabsProps } from '../capture.domain';

const kindTabs = {
  step: { label: 'Step', icon: Timer },
  group: { label: 'Step group', icon: Layers },
  task: { label: 'Task', icon: SquareCheck },
  routine: { label: 'Routine', icon: RefreshCw },
  block: { label: 'Block', icon: CalendarClock },
};

export function CaptureKindTabs({
  kinds,
  kind: chosenKind,
  canChoose,
  onChoose,
}: CaptureKindTabsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="tablist" aria-label="What to add" style={styles.tabs}>
      {kinds.map(kind => {
        const { label, icon: Icon } = kindTabs[kind];
        const isChosen = kind === chosenKind;
        return (
          <Pressable
            key={kind}
            role="tab"
            aria-selected={isChosen}
            disabled={!canChoose}
            style={StyleSheet.flatten([styles.tab, isChosen && styles.chosenTab])}
            onPress={() => onChoose(kind)}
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
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  chosenLabel: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
