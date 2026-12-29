import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { ChosenLabelRowProps } from '../label-picker.domain';
import { LabelPickText } from './LabelPickText.component';

export function ChosenLabelRow({ label, path, onRemove }: ChosenLabelRowProps) {
  const styles = useStyles();

  return (
    <View role="listitem" aria-label={label.name} style={styles.row}>
      <LabelPickText label={label} info={path === '' ? '' : `In ${path}`} />
      <IconButton label={`Remove ${label.name}`} icon={X} onPress={onRemove} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingVertical: 2,
    paddingLeft: cardPadding,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
}));
