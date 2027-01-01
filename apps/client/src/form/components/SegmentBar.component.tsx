import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import type { SegmentFieldProps } from '../segment.domain';
import { SegmentField } from './SegmentField.component';

export function SegmentBar<Value extends string>(fieldProps: SegmentFieldProps<Value>) {
  const styles = useStyles();

  return (
    <View style={styles.bar}>
      <SegmentField {...fieldProps} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
}));
