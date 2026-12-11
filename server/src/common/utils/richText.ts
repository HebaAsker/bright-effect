import sanitizeHtml from 'sanitize-html';
import type { LocalizedValue } from '../db/localizedSchemas';

/**
 * Rich text arrives from the dashboard editor, so it is cleaned on the server
 * before it is stored. Anything not on this list is dropped, which keeps stored
 * HTML free of scripts, event handlers and external frames.
 */
const options: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'strong', 'em', 'u', 's', 'ul', 'ol', 'li', 'blockquote',
    'h2', 'h3', 'h4', 'a', 'img', 'figure', 'figcaption', 'table', 'thead',
    'tbody', 'tr', 'th', 'td',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': [],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, options);
}

/** Cleans both languages of a rich text field, leaving the shape intact. */
export function sanitizeLocalizedRichText(value: LocalizedValue): LocalizedValue {
  return {
    ar: value.ar ? sanitizeRichText(value.ar) : value.ar,
    en: value.en ? sanitizeRichText(value.en) : value.en,
  };
}
