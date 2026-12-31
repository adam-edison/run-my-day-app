import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PlanCalendarProps } from '../task-view-plan.domain';
import { PlanCellButton } from './PlanCellButton.component';

export function PlanCalendar({
  label,
  weekdays,
  cells,
  cellsPerRow,
  onChooseCell,
}: PlanCalendarProps) {
  const styles = useStyles();
  const rowCount = Math.ceil(cells.length / cellsPerRow);
  const rows = Array.from({ length: rowCount }, (_, row) =>
    cells.slice(row * cellsPerRow, (row + 1) * cellsPerRow)
  );

  return (
    <View role="group" aria-label={label} style={styles.calendar}>
      {weekdays.length > 0 && (
        <View style={styles.row} aria-hidden>
          {weekdays.map(weekday => (
            <ThemedText key={weekday} variant="muted" style={styles.weekday}>
              {weekday}
            </ThemedText>
          ))}
        </View>
      )}
      {rows.map(row => (
        <View key={row[0]?.id} style={styles.row}>
          {row.map(cell => (
            <PlanCellButton key={cell.id} cell={cell} onPress={() => onChooseCell(cell.id)} />
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  calendar: { borderBottomWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    paddingTop: 6,
    paddingBottom: 3,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
  },
}));
