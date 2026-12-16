import {
  type KeptTaskViewEdit,
  type TaskViewPickerActorRef,
  type TaskViewPickerSnapshot,
  toKeptTaskViewEdit,
} from '@run-my-day/core/task-view-picker';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAppClients } from '../../app.context';
import type { KeptInputInterface } from '../../authentication/authentication.domain';
import {
  useAddressKey,
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';

export function useKeptTaskViewEdit(
  snapshot: TaskViewPickerSnapshot,
  actorRef: TaskViewPickerActorRef,
  isReady: boolean
): void {
  const { keptInput } = useAppClients();
  const key = useAddressKey('task-view-edit');
  const [edit] = toKeptTaskViewEdit(snapshot.context);
  useKeepOnExpiry(key, edit ?? null);
  useRestoreKeptInput<KeptTaskViewEdit>(key, isReady, kept =>
    actorRef.send({ type: 'editRestored', edit: kept })
  );

  useEffect(() => {
    const target = Platform.OS === 'web' ? globalThis.document : null;
    const keepOnPageHide = toPageHideKeeper(actorRef, key, keptInput);
    target?.addEventListener('visibilitychange', keepOnPageHide);
    return () => target?.removeEventListener('visibilitychange', keepOnPageHide);
  }, [actorRef, key, keptInput]);
}

function toPageHideKeeper(
  actorRef: TaskViewPickerActorRef,
  key: string,
  keptInput: KeptInputInterface
): () => void {
  return () => {
    const [pending] = toKeptTaskViewEdit(actorRef.getSnapshot().context);
    const isHidden = globalThis.document.visibilityState === 'hidden';
    if (isHidden && pending !== undefined) {
      keptInput.keep(key, pending);
      return;
    }

    keptInput.remove(key);
  };
}
