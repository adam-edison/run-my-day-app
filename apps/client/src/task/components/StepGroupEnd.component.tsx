import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import {
  emptyGroupHeight,
  groupEndIndents,
  guideWidth,
  type StepGroupEndProps,
} from '../step-list-row.domain';

export function StepGroupEnd({ row, mode, height, isTaken }: StepGroupEndProps) {
  const styles = useStyles();
  const { groupKey, isGroupEmpty, isStriped, outerGroupKeys } = row;

  return (
    <View
      style={[
        styles.end,
        { height: isGroupEmpty ? emptyGroupHeight : height, paddingLeft: groupEndIndents[mode] },
        isStriped && styles.stripedEnd,
        isGroupEmpty && styles.emptyGroup,
      ]}
    >
      {[...outerGroupKeys, groupKey].map(key => (
        <View key={key} style={styles.guide} />
      ))}
      {isGroupEmpty && !isTaken && (
        <ThemedText variant="muted" style={styles.text}>
          Empty group
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  end: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  stripedEnd: { backgroundColor: colors.stripe },
  emptyGroup: { borderBottomWidth: 1, borderColor: colors.border },
  guide: {
    alignSelf: 'stretch',
    width: guideWidth,
    marginLeft: 5,
    marginRight: 10,
    backgroundColor: colors.border,
  },
  text: { fontSize: fontSize.caption },
}));
