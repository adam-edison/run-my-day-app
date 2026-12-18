export function renderMarkdown(text: string): string {
  return text
    .split(/\n{2,}/)
    .map(renderBlock)
    .join('\n');
}

function renderBlock(block: string): string {
  if (block.startsWith('- ')) return renderList(block);
  const listStart = block.indexOf('\n- ');
  if (listStart < 0) return `<p>${renderInline(block)}</p>`;
  return `<p>${renderInline(block.slice(0, listStart))}</p>${renderList(block.slice(listStart + 1))}`;
}

function renderList(block: string): string {
  const items = block.split(/\n(?=- )/).map(item => `<li>${renderInline(item.slice(2))}</li>`);
  return `<ul>${items.join('')}</ul>`;
}

function renderInline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, url => `<a href="${url}">${url}</a>`)
    .replace(/\n/g, '<br>');
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
