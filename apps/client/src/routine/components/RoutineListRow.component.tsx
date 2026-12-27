import { ItemRow } from '../../navigation/components/ItemRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { RoutineListRowProps } from '../routine.domain';
import { toRoutineRowLabel, toRoutineRowText } from '../routine.messages';
import { RoutineRunButton } from './RoutineRunButton.component';

export function RoutineListRow({ routine, runPhase, isStriped, onOpenRun }: RoutineListRowProps) {
  const styles = useStyles();
  const { id, name } = routine;
  const text = toRoutineRowText(routine, runPhase);

  return (
    <ItemRow
      pathname="/routines/[id]"
      id={id}
      label={toRoutineRowLabel(name, text)}
      name={name}
      text={text}
      textStyle={runPhase === 'running' && styles.running}
      style={[styles.row, isStriped && styles.stripedRow]}
    >
      <RoutineRunButton name={name} runPhase={runPhase} onPress={() => onOpenRun(id)} />
    </ItemRow>
  );
}

const useStyles = themedStyles(colors => ({
  row: { paddingRight: 4 },
  stripedRow: { backgroundColor: colors.stripe },
  running: { color: colors.focus, fontFamily: fontFamily.semibold },
}));
