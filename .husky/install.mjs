import process from 'node:process';

const isProduction = process.env.NODE_ENV === 'production';
const isCi = process.env.CI === 'true';

if (!isProduction && !isCi) {
  const { default: husky } = await import('husky');
  process.stdout.write(husky());
}
