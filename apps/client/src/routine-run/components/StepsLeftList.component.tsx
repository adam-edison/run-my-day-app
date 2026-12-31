import { toCountText } from '@run-my-day/core/task';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { StepsLeftListProps } from '../routine-run.domain';
import { StepLeftRow } from './StepLeftRow.component';

export function StepsLeftList({ sections }: StepsLeftListProps) {
  const styles = useStyles();

  return sections.map(({ key, name, steps }) => {
    const title = `Left in ${name}`;
    return (
      <View key={key} style={styles.section}>
        <View style={styles.header}>
          <ThemedText role="heading" aria-level={3} numberOfLines={1} style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText variant="muted" style={styles.count}>
            {toCountText(steps.length, 'step')}
          </ThemedText>
        </View>
        <View role="list" aria-label={title}>
          {steps.map(step => (
            <StepLeftRow key={step.key} step={step} />
          ))}
        </View>
      </View>
    );
  });
}

const useStyles = themedStyles(colors => ({
  section: { marginTop: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  title: { flexShrink: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  count: { flexShrink: 0, fontSize: fontSize.caption },
}));
