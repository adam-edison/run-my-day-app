import process from 'node:process';

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  const isCi = process.env.CI === 'true';

  if (!isProduction && !isCi) {
    const { default: husky } = await import('husky');
    const message = husky();
    process.stdout.write(message);
  }
}

await main();
