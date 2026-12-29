import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { RunStepHeadingProps } from '../routine-run.domain';

export function RunStepHeading({ title, reason, children }: RunStepHeadingProps) {
  const styles = useStyles();

  return (
    <View>
      {reason !== null && (
        <ThemedText variant="muted" numberOfLines={1} style={styles.reason}>
          {reason}
        </ThemedText>
      )}
      <ThemedText
        role="heading"
        aria-level={2}
        aria-label={title}
        numberOfLines={2}
        style={styles.name}
      >
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  reason: { lineHeight: 20, textAlign: 'center' },
  name: { fontFamily: fontFamily.semibold, fontSize: 33, lineHeight: 40, textAlign: 'center' },
}));
