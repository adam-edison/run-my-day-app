import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import { emptyGroupHeight, guideWidth, type StepGroupEndProps } from '../step-list-row.domain';

export function StepGroupEnd({ row, height }: StepGroupEndProps) {
  const styles = useStyles();
  const { isGroupEmpty, isStriped } = row;

  return (
    <View
      style={[
        styles.end,
        { height: isGroupEmpty ? emptyGroupHeight : height },
        isStriped && styles.stripedEnd,
        isGroupEmpty && styles.emptyGroup,
      ]}
    >
      <View style={styles.guide} />
      {isGroupEmpty && (
        <ThemedText variant="muted" style={styles.text}>
          Empty group
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  end: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card },
  stripedEnd: { backgroundColor: colors.stripe },
  emptyGroup: { borderBottomWidth: 1, borderColor: colors.border },
  guide: {
    alignSelf: 'stretch',
    width: guideWidth,
    marginLeft: 38,
    marginRight: 10,
    backgroundColor: colors.border,
  },
  text: { fontSize: fontSize.caption },
}));
