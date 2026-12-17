import { Link } from 'expo-router';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { DuplicateLinkProps } from '../task.domain';

export function DuplicateLink({ duplicateOf }: DuplicateLinkProps) {
  const styles = useStyles();

  return (
    <ThemedText variant="muted">
      {'Duplicate of '}
      <Link href={{ pathname: '/tasks/[id]', params: { id: duplicateOf.id } }} style={styles.link}>
        {duplicateOf.title}
      </Link>
    </ThemedText>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    color: colors.accentForeground,
    fontFamily: fontFamily.semibold,
    textDecorationLine: 'underline',
  },
}));
