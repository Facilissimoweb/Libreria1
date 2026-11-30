import type { IncomingMessage, ServerResponse } from 'node:http';

const MAX_GUTENBERG_TEXT_BYTES = 4 * 1024 * 1024;
const USER_AGENT = 'Ru-Libreria/1.0 public-domain text importer';

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

const isPublicDomainInItaly = (book: any) => {
  const authors = Array.isArray(book.authors) ? book.authors : [];
  return book.copyright === false
    && authors.length > 0
    && authors.every((author: any) =>
      typeof author.death_year === 'number' && author.death_year <= new Date().getFullYear() - 71
    );
};

const readTextWithLimit = async (response: Response) => {
  const declaredLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_GUTENBERG_TEXT_BYTES) {
    await response.body?.cancel();
    throw new Error('Il testo supera il limite di trasferimento di 4 MB previsto per Project Gutenberg.');
  }
  if (!response.body) throw new Error('Project Gutenberg non ha restituito un file leggibile.');

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_GUTENBERG_TEXT_BYTES) {
      await reader.cancel();
      throw new Error('Il testo supera il limite di trasferimento di 4 MB previsto per Project Gutenberg.');
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder('utf-8').decode(bytes);
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return sendJson(response, 405, { error: 'Metodo non consentito.' });
  }

  const requestUrl = new URL(request.url || '/', 'http://localhost');
  const search = requestUrl.searchParams.get('search');
  const bookId = requestUrl.searchParams.get('bookId');
  const headers = { 'User-Agent': USER_AGENT };

  if (search !== null && bookId === null) {
    const query = search.trim();
    if (query.length < 3 || query.length > 200) {
      return sendJson(response, 400, { error: 'La ricerca deve contenere da 3 a 200 caratteri.' });
    }

    try {
      const upstream = await fetch(`https://gutendex.com/books/?search=${encodeURIComponent(query)}`, {
        headers: {
          ...headers,
          Accept: 'application/json',
        },
      });
      const contentType = upstream.headers.get('content-type') || '';
      // Cloudflare often challenges Vercel IPs with HTML 403 — degrade to empty results
      // so the UI can keep using Open Library / Google Books / buy links.
      if (!upstream.ok || !contentType.includes('application/json')) {
        response.setHeader('Cache-Control', 'public, max-age=60');
        return sendJson(response, 200, {
          count: 0,
          results: [],
          unavailable: true,
          reason: upstream.ok ? 'invalid_content_type' : `upstream_http_${upstream.status}`,
        });
      }

      const data = await upstream.json();
      if (!Array.isArray(data.results)) {
        return sendJson(response, 200, { count: 0, results: [], unavailable: true, reason: 'invalid_payload' });
      }

      response.setHeader('Cache-Control', 'public, max-age=300');
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      return response.end(JSON.stringify(data));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Errore durante la ricerca su Gutendex.';
      return sendJson(response, 200, { count: 0, results: [], unavailable: true, reason: message });
    }
  }

  if (bookId !== null && search === null) {
    if (!/^\d{1,10}$/.test(bookId)) {
      return sendJson(response, 400, { error: 'Identificativo Project Gutenberg non valido.' });
    }

    try {
      const metadataResponse = await fetch(`https://gutendex.com/books/${bookId}`, { headers });
      if (!metadataResponse.ok) {
        return sendJson(response, 502, { error: `Metadati Gutenberg non disponibili (HTTP ${metadataResponse.status}).` });
      }

      const book = await metadataResponse.json();
      if (!isPublicDomainInItaly(book)) {
        return sendJson(response, 403, { error: 'Quest’opera non risulta di pubblico dominio in Italia.' });
      }

      const textUrl = Object.entries(book.formats || {})
        .find(([format]) => format.startsWith('text/plain'))?.[1];
      if (typeof textUrl !== 'string') {
        return sendJson(response, 404, { error: 'Per quest’opera non è disponibile un file di testo semplice.' });
      }

      const parsedTextUrl = new URL(textUrl);
      if (parsedTextUrl.protocol !== 'https:' || parsedTextUrl.hostname !== 'www.gutenberg.org') {
        return sendJson(response, 502, { error: 'Gutendex ha restituito un indirizzo di testo non valido.' });
      }

      const textResponse = await fetch(parsedTextUrl, { headers, redirect: 'error' });
      if (!textResponse.ok) {
        return sendJson(response, 502, { error: `Download da Project Gutenberg non riuscito (HTTP ${textResponse.status}).` });
      }

      let text = await readTextWithLimit(textResponse);
      const start = text.search(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i);
      const end = text.search(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
      if (start >= 0) text = text.slice(text.indexOf('\n', start) + 1);
      if (end >= 0) text = text.slice(0, end);

      text = text.trim();
      if (!text) {
        return sendJson(response, 502, { error: 'Il file scaricato da Project Gutenberg è vuoto.' });
      }

      response.setHeader('Content-Type', 'text/plain; charset=utf-8');
      response.setHeader('Content-Length', Buffer.byteLength(text, 'utf8'));
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Cache-Control', 'private, no-store');
      return response.end(text);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Errore durante il download da Project Gutenberg.';
      return sendJson(response, 502, { error: message });
    }
  }

  return sendJson(response, 400, { error: 'Specificare una ricerca o un identificativo Gutenberg.' });
}
