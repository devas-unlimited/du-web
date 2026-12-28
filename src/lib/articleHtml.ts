import DOMPurify from 'dompurify';

export function articleHtml(body: string) {
  // Preserve paragraphs and headings written in the original plain-text editor.
  if (!/^<(p|h[23]|ul|ol|blockquote|img|hr|pre)\b/i.test(body)) {
    const escaped = body.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    body = escaped
      .split(/\n\s*\n/)
      .map((block) =>
        block.startsWith('## ') ? `<h2>${block.slice(3)}</h2>` : `<p>${block.replace(/\n/g, '<br>')}</p>`,
      )
      .join('');
  }
  return DOMPurify.sanitize(body, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h2',
      'h3',
      'strong',
      'em',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'blockquote',
      'hr',
      'a',
      'img',
      'code',
      'pre',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'start'],
    ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i,
  });
}
