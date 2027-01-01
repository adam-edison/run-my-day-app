import { fewestStepParts } from '@run-my-day/core/task-editor';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { StepPartCountProps } from '../step-split.domain';

export function StepPartCount({ count, highestCount, onChange }: StepPartCountProps) {
  const styles = useStyles();

  return (
    <View role="group" aria-label={`Steps, ${count}`} style={styles.row}>
      <ThemedText style={styles.label}>Steps</ThemedText>
      <View style={styles.stepper}>
        <View style={styles.arrow}>
          <IconButton
            label="One step fewer"
            icon={ChevronLeft}
            tone="plain"
            disabled={count <= fewestStepParts}
            onPress={() => onChange(count - 1)}
          />
        </View>
        <ThemedText style={styles.count}>{count}</ThemedText>
        <View style={[styles.arrow, styles.lastArrow]}>
          <IconButton
            label="One step more"
            icon={ChevronRight}
            tone="plain"
            disabled={count >= highestCount}
            onPress={() => onChange(count + 1)}
          />
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', alignItems: 'center', height: 44 },
  label: { flex: 1 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  arrow: { alignItems: 'center', justifyContent: 'center', width: 44, height: 36 },
  lastArrow: { borderLeftWidth: 1, borderColor: colors.input },
  count: { width: 36, fontFamily: fontFamily.semibold, textAlign: 'center' },
}));
