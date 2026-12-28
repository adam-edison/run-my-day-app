import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { LabelPickTextProps } from '../label-picker.domain';
import { LabelName } from './LabelName.component';

export function LabelPickText({ label, info }: LabelPickTextProps) {
  const styles = useStyles();

  return (
    <View style={styles.texts}>
      <LabelName label={label} isStrong />
      {info !== '' && (
        <ThemedText variant="muted" style={styles.info}>
          {info}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  texts: { flex: 1, minWidth: 0 },
  info: { fontSize: 13, lineHeight: 17 },
}));
