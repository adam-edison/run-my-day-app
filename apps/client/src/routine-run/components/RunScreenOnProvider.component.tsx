import { type PropsWithChildren, useMemo, useState } from 'react';

import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';
import { useRunningRoutine } from '../hooks/use-routine-run.hook';
import { RunScreenOnContext } from '../routine-run.context';

export function RunScreenOnProvider({ children }: PropsWithChildren) {
  const { isGoing } = useRunningRoutine(false);
  const [isRunPageShown, setIsRunPageShown] = useState(false);
  const screenOn = useKeptScreenOn({ isRunGoing: isGoing, isRunPageShown });
  const value = useMemo(() => ({ screenOn, setIsRunPageShown }), [screenOn]);
  return <RunScreenOnContext value={value}>{children}</RunScreenOnContext>;
}
