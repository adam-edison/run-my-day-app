module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{html,js,css,wasm,png,ico,ttf}'],
  globIgnores: [],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
  navigateFallback: '/index.html',
};
