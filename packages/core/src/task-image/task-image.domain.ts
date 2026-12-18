import { z } from 'zod';

export const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

export const IMAGE_MAX_MEGABYTES = IMAGE_MAX_BYTES / (1024 * 1024);

export const IMAGE_UPLOAD_MAX_REQUEST_BYTES = IMAGE_MAX_BYTES + 1024 * 1024;

export const IMAGE_PATH_PREFIX = '/api/images/';

export const imageTypes = ['image/jpeg', 'image/png'] as const;

export const imageTypeSchema = z.enum(imageTypes);

export const uploadTaskImageRequestSchema = z.strictObject({
  taskId: z.uuid(),
  image: z.file(),
});

export const taskImageSchema = z.strictObject({ id: z.uuid() });

export const taskImageIdRequestSchema = z.strictObject({ id: z.uuid() });

export const taskImageFileSchema = z.strictObject({
  headers: z.strictObject({
    'cache-control': z.string(),
    'x-content-type-options': z.literal('nosniff'),
  }),
  body: z.file().mime([...imageTypes]),
});

export type ImageType = z.infer<typeof imageTypeSchema>;

export type UploadTaskImageRequest = z.infer<typeof uploadTaskImageRequestSchema>;

export type TaskImage = z.infer<typeof taskImageSchema>;

export type TaskImageIdRequest = z.infer<typeof taskImageIdRequestSchema>;

export type TaskImageFile = z.infer<typeof taskImageFileSchema>;

export interface ImageSignature {
  type: ImageType;
  bytes: number[];
}
