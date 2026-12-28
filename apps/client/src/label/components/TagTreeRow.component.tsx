import { Pressable, View } from 'react-native';

import { TickBox } from '../../form/components/TickBox.component';
import { useSpaceToggle } from '../../form/hooks/use-space-toggle.hook';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TagTreeRowProps } from '../label-picker.domain';
import { LabelFoldButton } from './LabelFoldButton.component';
import { LabelName } from './LabelName.component';
import { LevelGuides } from './LevelGuides.component';

export function TagTreeRow({ row, isChosen, onToggleFold, onPress }: TagTreeRowProps) {
  const styles = useStyles();
  const choiceRef = useSpaceToggle(onPress);

  return (
    <View role="listitem" aria-level={row.level} style={styles.row}>
      <LevelGuides level={row.level} />
      <LabelFoldButton row={row} onToggle={onToggleFold} />
      <Pressable
        ref={choiceRef}
        role="checkbox"
        aria-label={row.label.name}
        aria-checked={isChosen}
        style={styles.choice}
        onPress={onPress}
      >
        <View style={styles.name}>
          <LabelName label={row.label} isStrong />
        </View>
        <TickBox isChecked={isChosen} />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  choice: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 45,
    paddingVertical: 5,
    paddingLeft: 3,
    paddingRight: cardPadding,
  },
  name: { flex: 1, minWidth: 0 },
}));
