import { Link } from 'expo-router';
import { useContext } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRowHold } from '../hooks/use-row-hold.hook';
import { holdableStyle, type RowLinkProps } from '../navigation.domain';
import { TrailContext } from '../trail.context';
import { toTrailParams } from '../trail';

export function RowLink({
  pathname,
  id,
  label,
  isDisabled,
  style,
  onHold,
  children,
}: RowLinkProps) {
  const trail = useContext(TrailContext);
  const trailParams = toTrailParams(trail);
  const holdProps = useRowHold(onHold);
  const linkStyle = StyleSheet.flatten([style, onHold !== undefined && holdableStyle]);

  if (isDisabled) {
    return (
      <View aria-label={label} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Link href={{ pathname, params: { id, ...trailParams } }} asChild>
      <Pressable aria-label={label} {...holdProps} style={linkStyle}>
        {children}
      </Pressable>
    </Link>
  );
}
