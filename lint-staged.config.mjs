export default {
  '*.{ts,tsx,js,cjs,mjs}': [
    'eslint --fix --max-warnings 0 --no-warn-ignored',
    'prettier --write',
    () => 'npm run typecheck',
    'tsx tools/harness/run-related-unit-tests.script.ts',
  ],
  '!(*.ts|*.tsx|*.js|*.cjs|*.mjs)': 'prettier --write --ignore-unknown',
};
