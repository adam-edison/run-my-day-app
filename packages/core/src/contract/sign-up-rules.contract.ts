import { oc } from '@orpc/contract';
import { z } from 'zod';

const signUpRulesSchema = z.strictObject({ needsInvitationCode: z.boolean() });

export type SignUpRules = z.infer<typeof signUpRulesSchema>;

export const signUpRulesContract = oc
  .route({
    method: 'GET',
    path: '/sign-up-rules',
    summary: 'Report what a person needs to create an account',
  })
  .input(z.strictObject({}))
  .output(signUpRulesSchema);
