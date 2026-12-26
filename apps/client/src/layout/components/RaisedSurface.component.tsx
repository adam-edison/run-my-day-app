import { View } from 'react-native';

import { RaisedSurfaceContext } from '../../theme/raised-surface.context';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { RaisedSurfaceProps } from '../layout.domain';

export function RaisedSurface(props: RaisedSurfaceProps) {
  return (
    <RaisedSurfaceContext value={true}>
      <RaisedView {...props} />
    </RaisedSurfaceContext>
  );
}

function RaisedView({ shape, style, ...viewProps }: RaisedSurfaceProps) {
  const styles = useStyles();
  return <View {...viewProps} style={[styles.surface, styles[shape], style]} />;
}

const useStyles = themedStyles(colors => ({
  surface: { backgroundColor: colors.card, boxShadow: colors.raisedShadow },
  menu: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.base },
  dialog: { borderRadius: radius.base },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  drawer: {},
}));
