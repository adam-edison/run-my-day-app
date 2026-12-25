import { toLoopText } from '@run-my-day/core/routine-run';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Layers from 'lucide-react-native/icons/layers';
import { View } from 'react-native';

import { MutedIcon } from '../../theme/components/MutedIcon.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { RunStepNamesProps } from '../routine-run.domain';
import { RunLoopBars } from './RunLoopBars.component';

export function RunStepNames({ step }: RunStepNamesProps) {
  const styles = useStyles();
  const { group, loopNumber, loopCount, stepTitle, taskTitle } = step;
  const loopText = toLoopText(step);
  const isTaskNamed = group !== null || taskTitle !== stepTitle;
  const isRoundBelow = group !== null && loopText === '' && group.roundCount > 1;

  return (
    <View style={styles.names}>
      {isTaskNamed && (
        <View style={styles.path}>
          <MutedIcon icon={ClipboardList} />
          <ThemedText variant="muted" numberOfLines={1} style={styles.pathName}>
            {taskTitle}
          </ThemedText>
          {group !== null && !isRoundBelow && (
            <>
              <ThemedText variant="muted" aria-hidden>
                ›
              </ThemedText>
              <GroupRound group={group} />
            </>
          )}
        </View>
      )}
      <ThemedText
        role="heading"
        aria-level={2}
        aria-label={stepTitle}
        variant="pageTitle"
        numberOfLines={2}
        style={styles.centered}
      >
        {stepTitle}
      </ThemedText>
      {isRoundBelow && (
        <>
          <View style={styles.path}>
            <GroupRound group={group} />
          </View>
          <RunLoopBars number={group.roundNumber} count={group.roundCount} />
        </>
      )}
      {loopText !== '' && (
        <>
          <ThemedText variant="label" style={styles.centered}>
            {loopText}
          </ThemedText>
          <RunLoopBars number={loopNumber} count={loopCount} />
        </>
      )}
    </View>
  );
}

function GroupRound({ group }: { group: NonNullable<RunStepNamesProps['step']['group']> }) {
  const styles = useStyles();

  return (
    <>
      <MutedIcon icon={Layers} />
      <ThemedText variant="muted" numberOfLines={1} style={styles.pathName}>
        {group.name}
      </ThemedText>
      {group.roundCount > 1 && (
        <ThemedText variant="label" style={styles.round}>
          {`${group.roundNumber} of ${group.roundCount}`}
        </ThemedText>
      )}
    </>
  );
}

const useStyles = themedStyles(() => ({
  names: { gap: spacing.xs },
  path: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minWidth: 0,
  },
  pathName: { flexShrink: 1, minWidth: 0, fontSize: fontSize.label },
  round: { flexShrink: 0, fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' },
}));
