import { toLabelRows } from '@run-my-day/core/label';
import { toCountText } from '@run-my-day/core/task';
import { Pressable, View } from 'react-native';

import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { CategoryPickerProps } from '../label-picker.domain';
import { LabelPickerFrame } from './LabelPickerFrame.component';
import { LabelPickerHeading } from './LabelPickerHeading.component';
import { LabelPickRow } from './LabelPickRow.component';

export function CategoryPicker({
  list,
  categoryId,
  onChoose,
  onEditList,
  onClose,
}: CategoryPickerProps) {
  const styles = useStyles();
  const { labels, taskCounts } = list;
  const rows = toLabelRows({ labels, kind: 'category', collapsedIds: [] });

  return (
    <LabelPickerFrame
      kind="category"
      list={list}
      onCreated={({ id }) => onChoose(id)}
      onClose={onClose}
      renderFound={label => (
        <LabelPickRow
          key={label.id}
          label={label}
          info={toCountText(taskCounts[label.id] ?? 0, 'task')}
          role="radio"
          isChosen={label.id === categoryId}
          onPress={() => onChoose(label.id)}
        />
      )}
    >
      <LabelPickerHeading title="Categories" onEditList={onEditList} />
      <View role="radiogroup" aria-label="Category">
        <Pressable
          role="radio"
          aria-label="No category"
          aria-checked={categoryId === null}
          style={styles.none}
          onPress={() => onChoose(null)}
        >
          <ThemedText style={styles.noneText}>No category</ThemedText>
          <ChosenMark isShown={categoryId === null} />
        </Pressable>
        {rows.map(({ label }) => (
          <LabelPickRow
            key={label.id}
            label={label}
            info={toCountText(taskCounts[label.id] ?? 0, 'task')}
            role="radio"
            isChosen={label.id === categoryId}
            onPress={() => onChoose(label.id)}
          />
        ))}
      </View>
    </LabelPickerFrame>
  );
}

const useStyles = themedStyles(colors => ({
  none: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  noneText: { flex: 1, fontFamily: fontFamily.semibold, fontSize: 14.5 },
}));
