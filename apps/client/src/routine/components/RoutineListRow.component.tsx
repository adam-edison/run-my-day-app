import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { RoutineListRowProps } from '../routine.domain';
import { toRoutineRowLabel, toRoutineRowText } from '../routine.messages';
import { RoutineRunButton } from './RoutineRunButton.component';

export function RoutineListRow({ routine, runPhase, isStriped, onOpenRun }: RoutineListRowProps) {
  const styles = useStyles();
  const { id, name } = routine;
  const text = toRoutineRowText(routine, runPhase);

  return (
    <View role="listitem" style={[styles.row, isStriped && styles.stripedRow]}>
      <RowLink
        pathname="/routines/[id]"
        id={id}
        label={toRoutineRowLabel(name, text)}
        isDisabled={false}
        style={styles.link}
      >
        <ThemedText numberOfLines={2} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText
          variant="muted"
          numberOfLines={1}
          style={[styles.side, runPhase === 'running' && styles.running]}
        >
          {text}
        </ThemedText>
      </RowLink>
      <RoutineRunButton name={name} runPhase={runPhase} onPress={() => onOpenRun(id)} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  link: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingRight: 10,
  },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
  side: { flexShrink: 0, paddingLeft: 10, fontSize: 13.5, lineHeight: 18 },
  running: { color: colors.focus, fontFamily: fontFamily.semibold },
}));
