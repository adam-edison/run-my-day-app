import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  ImageUploadEffects,
  ImageUploadEvent,
  ImageUploadMachineTypes,
  ImageUploadPieceInput,
  ImageUploadRejection,
  TaskImageApiInterface,
} from './image-upload.domain';
import { IMAGE_MAX_BYTES, imageTypes, type UploadTaskImageRequest } from './task-image.domain';
import { toImageMarkdown } from './task-image.helpers';

export function createImageUploadMachine(
  imageApi: TaskImageApiInterface,
  effects: ImageUploadEffects
) {
  return setup({
    types: {} as ImageUploadMachineTypes,
    actors: { upload: createUploadRequest(imageApi) },
    actions: {
      chooseImage: assign(toChosenContents),
      refuseImage: assign(toRefusalContents),
      recordRejection: assign(toRejectionContents),
      insertImage: ({ context, event }) => {
        assertEvent(event, 'uploaded');
        const fileName = context.chosenImage?.name ?? 'image';
        const markdown = toImageMarkdown(fileName, event.image.id);
        effects.insertImage(markdown);
      },
    },
    guards: { isImageAllowed: ({ event }) => isImageAllowed(event) },
  }).createMachine({
    context: ({ input }) => ({ ...input, rejection: null, chosenImage: null }),
    initial: 'ready',
    states: {
      ready: {
        on: {
          imageChosen: [
            { guard: 'isImageAllowed', target: 'uploading', actions: 'chooseImage' },
            { actions: 'refuseImage' },
          ],
        },
      },
      uploading: {
        invoke: {
          src: 'upload',
          input: ({ context }) => toUploadRequest(context.taskId, context.chosenImage),
        },
        on: {
          uploaded: { target: 'ready', actions: 'insertImage' },
          rejected: { target: 'ready', actions: 'recordRejection' },
        },
      },
    },
  });
}

function toChosenContents({ event }: ImageUploadPieceInput) {
  assertEvent(event, 'imageChosen');
  return { chosenImage: event.image, rejection: null };
}

function toRefusalContents({ event }: ImageUploadPieceInput) {
  return { rejection: toLocalRejection(event) };
}

function toRejectionContents({ event }: ImageUploadPieceInput) {
  assertEvent(event, 'rejected');
  return { rejection: event.rejection };
}

function isImageAllowed(event: ImageUploadEvent): boolean {
  assertEvent(event, 'imageChosen');
  const { size, type } = event.image;
  const isKnownType = type === '' || imageTypes.some(imageType => imageType === type);
  return size <= IMAGE_MAX_BYTES && isKnownType;
}

function toLocalRejection(event: ImageUploadEvent): ImageUploadRejection {
  assertEvent(event, 'imageChosen');
  return event.image.size > IMAGE_MAX_BYTES ? 'tooLarge' : 'wrongType';
}

function toUploadRequest(taskId: string, image: File | null): UploadTaskImageRequest {
  if (image === null) {
    throw new Error('An upload needs a chosen image.');
  }

  return { taskId, image };
}

function createUploadRequest(imageApi: TaskImageApiInterface) {
  return fromCallback<ImageUploadEvent, UploadTaskImageRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptUpload(imageApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptUpload(
  imageApi: TaskImageApiInterface,
  request: UploadTaskImageRequest,
  signal: AbortSignal
): Promise<ImageUploadEvent> {
  try {
    const result = await imageApi.uploadImage(request, signal);
    return result.type === 'uploaded'
      ? { type: 'uploaded', image: result.image }
      : { type: 'rejected', rejection: result.rejection };
  } catch {
    return { type: 'rejected', rejection: 'failed' };
  }
}
