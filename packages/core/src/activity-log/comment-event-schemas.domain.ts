import { z } from 'zod';

const eventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemId: z.uuid(),
});

const commentText = z.string().min(1);
const noCommentText = z.null();
export const commentAddedEventSchema = toCommentEventSchema('added', noCommentText, commentText);
export const commentEditedEventSchema = toCommentEventSchema('edited', commentText, commentText);
export const commentDeletedEventSchema = toCommentEventSchema(
  'deleted',
  commentText,
  noCommentText
);

function toCommentEventSchema<
  EventType extends string,
  Old extends z.ZodType,
  New extends z.ZodType,
>(eventType: EventType, old: Old, next: New) {
  const textChange = z.strictObject({ old, new: next });
  return eventFieldsSchema.extend({
    itemType: z.literal('comment'),
    taskId: z.uuid(),
    eventType: z.literal(eventType),
    changes: z.strictObject({ text: textChange }),
  });
}
