import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CaptureKind, CaptureKindTabsProps } from '../capture.domain';

const kindLabels: Record<CaptureKind, string> = {
  step: 'Step',
  group: 'Step group',
  task: 'Task',
  routine: 'Routine',
  block: 'Block',
};

export function CaptureKindTabs({
  kinds,
  kind: chosenKind,
  canChoose,
  onChoose,
}: CaptureKindTabsProps) {
  const styles = useStyles();

  return (
    <View role="tablist" aria-label="What to add" style={styles.tabs}>
      {kinds.map(kind => {
        const isChosen = kind === chosenKind;
        return (
          <Pressable
            key={kind}
            role="tab"
            aria-selected={isChosen}
            disabled={!canChoose}
            style={styles.tab}
            onPress={() => onChoose(kind)}
          >
            <Text style={[styles.label, isChosen && styles.chosenLabel]}>{kindLabels[kind]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  tabs: { flexShrink: 0, flexDirection: 'row', gap: 1, paddingTop: 6, paddingHorizontal: 9 },
  tab: {
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: 8.5,
    borderRadius: radius.base,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  chosenLabel: { color: colors.foreground, fontFamily: fontFamily.bold },
}));
