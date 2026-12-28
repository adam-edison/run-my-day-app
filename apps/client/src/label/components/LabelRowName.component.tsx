import { toCountText } from '@run-my-day/core/task';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { LabelRowNameProps } from '../label-row.domain';
import { LabelName } from './LabelName.component';

export function LabelRowName({
  label,
  path = '',
  look,
  count,
  isChosen,
  onChoose,
}: LabelRowNameProps) {
  const styles = useStyles();
  const contents = (
    <>
      <View style={styles.name}>
        <LabelName label={label} isOneLine isStrong={look === 'page' || isChosen}>
          {path !== '' && <ThemedText style={styles.path}>{` in ${path}`}</ThemedText>}
        </LabelName>
      </View>
      <ThemedText variant="muted" style={styles.count}>
        {look === 'page' ? toCountText(count, 'task') : count}
      </ThemedText>
    </>
  );

  if (onChoose === undefined) {
    return <View style={styles.row}>{contents}</View>;
  }

  return (
    <Pressable
      role="button"
      aria-label={label.name}
      aria-pressed={isChosen}
      style={styles.row}
      onPress={() => onChoose(label.id)}
    >
      {contents}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 8,
    paddingLeft: 3,
  },
  name: { flex: 1, minWidth: 0 },
  path: { color: colors.mutedForeground, fontFamily: fontFamily.regular, fontSize: 14.5 },
  count: { flexShrink: 0, fontSize: 13.5 },
}));
