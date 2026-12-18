import { createImageUploadMachine } from '@run-my-day/core/task-image';
import { useMachine } from '@xstate/react';
import { useLayoutEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ImageUploadControls } from '../task-image.domain';
import { IMAGE_UPLOAD_ERRORS } from '../task-image.messages';

export function useImageUpload(
  taskId: string,
  insertImage: (markdown: string) => void
): ImageUploadControls {
  const { taskImageApi, imagePicker } = useAppClients();
  const insertRef = useRef(insertImage);
  useLayoutEffect(() => {
    insertRef.current = insertImage;
  });
  const [machine] = useState(() =>
    createImageUploadMachine(taskImageApi, {
      insertImage: markdown => insertRef.current(markdown),
    })
  );
  const [snapshot, send] = useMachine(machine, { input: { taskId } });
  const { rejection } = snapshot.context;

  return {
    isUploading: snapshot.value === 'uploading',
    errorMessage: rejection === null ? null : IMAGE_UPLOAD_ERRORS[rejection],
    chooseImage(): void {
      void imagePicker.pickImage().then(image => {
        if (image !== null) {
          send({ type: 'imageChosen', image });
        }
      });
    },
  };
}
