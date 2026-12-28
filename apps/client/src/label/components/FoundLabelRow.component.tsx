import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { type FoundLabelRowProps, labelRowHeights } from '../label-row.domain';
import { LabelRowMenu } from './LabelRowMenu.component';
import { LabelRowName } from './LabelRowName.component';

export function FoundLabelRow({
  label,
  path,
  index,
  look,
  onEdit,
  onDelete,
  ...nameProps
}: FoundLabelRowProps) {
  const styles = useStyles();
  const isStriped = look === 'page' && index % 2 === 1;

  return (
    <View
      role="listitem"
      aria-label={label.name}
      style={[
        styles.row,
        { height: labelRowHeights[look] },
        look === 'page' && styles.pageRow,
        (isStriped || nameProps.isChosen) && styles.stripedRow,
      ]}
    >
      <LabelRowName {...nameProps} label={label} path={path} look={look} />
      <LabelRowMenu label={label} onEdit={onEdit} onDelete={onDelete} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12 },
  pageRow: { borderBottomWidth: 1, borderColor: colors.border },
  stripedRow: { backgroundColor: colors.stripe },
}));
