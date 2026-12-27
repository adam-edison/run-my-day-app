import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { PageLineTitleProps } from '../layout.domain';

export function PageLineTitle({ name, count }: PageLineTitleProps) {
  const styles = useStyles();

  return (
    <>
      <ThemedText numberOfLines={1} style={styles.name}>
        {name}
      </ThemedText>
      <ThemedText variant="muted" style={styles.count}>
        {count}
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(() => ({
  name: { flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 15.5 },
  count: { flexShrink: 0, fontFamily: fontFamily.medium, fontSize: 12.5 },
}));
