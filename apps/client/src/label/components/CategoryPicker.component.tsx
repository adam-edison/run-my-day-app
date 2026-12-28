import { toLabelRows } from '@run-my-day/core/label';
import { Pressable, View } from 'react-native';

import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { CategoryPickerProps } from '../label-picker.domain';
import { CategoryPickRow } from './CategoryPickRow.component';
import { LabelPickerFrame } from './LabelPickerFrame.component';
import { LabelPickerHeading } from './LabelPickerHeading.component';

export function CategoryPicker({
  list,
  categoryId,
  onChoose,
  onEditList,
  onClose,
}: CategoryPickerProps) {
  const styles = useStyles();
  const { labels } = list;
  const rowProps = { list, categoryId, onChoose };
  const rows = toLabelRows({ labels, kind: 'category', collapsedIds: [] });

  return (
    <LabelPickerFrame
      kind="category"
      list={list}
      onCreated={({ id }) => onChoose(id)}
      onClose={onClose}
      renderFound={label => <CategoryPickRow key={label.id} label={label} {...rowProps} />}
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
          <CategoryPickRow key={label.id} label={label} {...rowProps} />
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
