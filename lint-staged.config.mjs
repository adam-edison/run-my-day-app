export default {
  '*.{ts,tsx,js,cjs,mjs}': [
    'eslint --fix --max-warnings 0 --no-warn-ignored',
    'prettier --write',
    () => 'npm run typecheck',
    'vitest related --run --project unit --passWithNoTests',
    'npm run test:component -- --passWithNoTests --findRelatedTests',
  ],
  '!(*.ts|*.tsx|*.js|*.cjs|*.mjs)': 'prettier --write --ignore-unknown',
};
