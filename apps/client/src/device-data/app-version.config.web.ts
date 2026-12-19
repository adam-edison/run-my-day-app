export function readAppVersion(): string {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[src][defer]');
  const sources = Array.from(scripts, script => script.src);
  return sources.join(' ');
}
