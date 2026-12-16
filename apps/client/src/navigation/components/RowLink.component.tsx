import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { RowLinkProps } from '../navigation.domain';

export function RowLink({ href, label, isDisabled, style, children }: RowLinkProps) {
  if (isDisabled) {
    return (
      <View aria-label={label} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Link href={href} asChild>
      <Pressable aria-label={label} style={style}>
        {children}
      </Pressable>
    </Link>
  );
}
