// Safe HTML sanitization and plain-text conversion helpers for RichTextEditor.

const ALLOWED_TAGS = new Set([
  'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE',
  'P', 'DIV', 'BR',
  'UL', 'OL', 'LI',
  'BLOCKQUOTE',
  'H2', 'H3', 'H4',
  'A',
]);

const ALLOWED_PROTOCOLS = /^(https?:|mailto:)/i;

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export function hasHtmlTags(value) {
  return /<\/?[a-z][\s\S]*>/i.test(String(value ?? ''));
}

export function plainTextToHtml(value) {
  const text = String(value ?? '');
  if (!text.trim()) return '';
  if (hasHtmlTags(text)) return text;
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  if (!paragraphs.length) return '';
  return paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function stripHtml(value) {
  const raw = String(value ?? '');
  if (!raw) return '';
  if (typeof DOMParser === 'undefined') {
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

export function sanitizeRichHtml(value) {
  const raw = String(value ?? '');
  if (!raw.trim()) return '';
  const html = hasHtmlTags(raw) ? raw : plainTextToHtml(raw);
  if (typeof DOMParser === 'undefined') {
    return escapeHtml(raw);
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const cleanNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const tag = node.tagName.toUpperCase();
    // Completely drop dangerous elements including their contents
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
      return null;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      const fragment = document.createDocumentFragment();
      Array.from(node.childNodes).forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) fragment.appendChild(cleaned);
      });
      return fragment;
    }

    // Normalize legacy tags
    const outTag = tag === 'STRIKE' ? 's' : tag.toLowerCase();
    const el = document.createElement(outTag);

    if (outTag === 'a') {
      const href = (node.getAttribute('href') || '').trim();
      if (ALLOWED_PROTOCOLS.test(href)) {
        el.setAttribute('href', href);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }

    Array.from(node.childNodes).forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) el.appendChild(cleaned);
    });
    return el;
  };

  const container = document.createElement('div');
  Array.from(doc.body.childNodes).forEach((child) => {
    const cleaned = cleanNode(child);
    if (cleaned) container.appendChild(cleaned);
  });

  return container.innerHTML;
}

const ARTICLE_BLOCK_TAGS = new Set(['P', 'DIV', 'UL', 'OL', 'BLOCKQUOTE', 'H2', 'H3', 'H4']);

// Turns any saved article body (plain text, <p> paragraphs, or the <div>/<br>
// lines a contentEditable produces) into the same clean list of paragraphs,
// so every article gets the same reading styles.
export function articleHtml(value) {
  const sanitized = sanitizeRichHtml(value);
  if (!sanitized || typeof document === 'undefined') return sanitized;
  const source = document.createElement('div');
  source.innerHTML = sanitized;
  const out = document.createElement('div');
  let current = null;

  const close = () => {
    if (!current) return;
    while (current.lastChild && current.lastChild.nodeName === 'BR') current.removeChild(current.lastChild);
    while (current.firstChild && current.firstChild.nodeName === 'BR') current.removeChild(current.firstChild);
    if ((current.textContent || '').replace(/\u00a0/g, ' ').trim()) out.appendChild(current);
    current = null;
  };
  const ensure = () => {
    if (!current) current = document.createElement('p');
    return current;
  };
  const walk = (nodes) => {
    Array.from(nodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!current && !(node.textContent || '').trim()) return;
        ensure().appendChild(node.cloneNode(true));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.tagName.toUpperCase();
      if (tag === 'BR') {
        if (!current) return;
        if (current.lastChild && current.lastChild.nodeName === 'BR') close();
        else current.appendChild(document.createElement('br'));
        return;
      }
      if (tag === 'P' || tag === 'DIV') {
        close();
        walk(node.childNodes);
        close();
        return;
      }
      if (ARTICLE_BLOCK_TAGS.has(tag)) {
        close();
        if ((node.textContent || '').trim()) out.appendChild(node.cloneNode(true));
        return;
      }
      ensure().appendChild(node.cloneNode(true));
    });
  };
  walk(source.childNodes);
  close();
  return out.innerHTML;
}

export function sanitizeInlineHtml(value) {
  const sanitized = sanitizeRichHtml(value);
  if (!sanitized) return '';
  if (typeof DOMParser === 'undefined') return sanitized;
  // Convert block wrappers into single spaces for inline excerpts/cards
  return sanitized
    .replace(/<\/(p|div|li|h[2-4]|blockquote)>\s*<(p|div|li|h[2-4]|blockquote)[^>]*>/gi, ' ')
    .replace(/<\/?(p|div|ul|ol|li|h[2-4]|blockquote)[^>]*>/gi, '')
    .trim();
}
