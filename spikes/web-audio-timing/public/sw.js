// Answers kokoro-js requests to Hugging Face with the copies this web app serves itself,
// so no request leaves for an outside server.
const HUGGING_FACE = 'https://huggingface.co/';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (!url.startsWith(HUGGING_FACE)) return;
  const localPath = '/hf/' + url.slice(HUGGING_FACE.length).split('?')[0];
  event.respondWith(fetch(localPath));
});
