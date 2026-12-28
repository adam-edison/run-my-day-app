import Pencil from 'lucide-react-native/icons/pencil';
import { View } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { LabelPickerHeadingProps } from '../label-picker.domain';
import { LabelFoldAll } from './LabelFoldAll.component';

export function LabelPickerHeading({ title, folds, onEditList }: LabelPickerHeadingProps) {
  const styles = useStyles();

  return (
    <View style={styles.heading}>
      <ThemedText role="heading" aria-level={3} style={styles.title}>
        {title}
      </ThemedText>
      {onEditList !== undefined && (
        <WordButton text="Edit list" icon={Pencil} onPress={onEditList} />
      )}
      {folds !== undefined && <LabelFoldAll folds={folds} />}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingLeft: cardPadding,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, fontSize: 14.5 },
}));
