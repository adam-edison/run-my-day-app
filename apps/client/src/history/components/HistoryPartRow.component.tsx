import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { type HistoryPartRowProps, partRowHeight } from '../history.domain';
import { HistoryRowFrame } from './HistoryRowFrame.component';
import { HistoryRowName } from './HistoryRowName.component';

export function HistoryPartRow({
  part,
  depth,
  isOpen,
  isStriped,
  onOpenEntry,
  onPressRow,
}: HistoryPartRowProps) {
  const styles = useStyles();
  const { type, id, name } = part;
  const isSection = type === 'section';
  const change = isSection ? part.change : part.entry.change;

  return (
    <HistoryRowFrame
      label={`${name}, ${change}`}
      change={change}
      isOpen={isSection ? isOpen : undefined}
      isStriped={isStriped}
      style={styles.row}
      onPress={() => (isSection ? onPressRow(id) : onOpenEntry(id))}
    >
      {Array.from({ length: depth }, (_, level) => (
        <View key={level} style={styles.guide} />
      ))}
      <HistoryRowName name={name} isStrong={isSection} isOpen={isSection ? isOpen : undefined} />
    </HistoryRowFrame>
  );
}

const useStyles = themedStyles(colors => ({
  row: { gap: 3, height: partRowHeight, paddingLeft: 61 },
  guide: {
    alignSelf: 'stretch',
    width: 2,
    marginLeft: 1,
    marginRight: 9,
    backgroundColor: colors.border,
  },
}));
