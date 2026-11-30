import type { IncomingMessage, ServerResponse } from 'node:http';

const MAX_GUTENBERG_TEXT_BYTES = 4 * 1024 * 1024;
const USER_AGENT = 'Ru-Libreria/1.0 public-domain text importer';
const PGLAF_MIRROR = 'https://gutenberg.pglaf.org';
const ITALY_PD_DEATH_YEAR_LIMIT = () => new Date().getFullYear() - 71;

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

const readTextWithLimit = async (upstream: Response) => {
  const declaredLength = Number(upstream.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_GUTENBERG_TEXT_BYTES) {
    await upstream.body?.cancel();
    throw new Error('Il testo supera il limite di trasferimento di 4 MB previsto per Project Gutenberg.');
  }
  if (!upstream.body) throw new Error('Project Gutenberg non ha restituito un file leggibile.');

  const reader = upstream.body.getReader();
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

const stripGutenbergBoilerplate = (text: string) => {
  let cleaned = text;
  const start = cleaned.search(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i);
  const end = cleaned.search(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (start >= 0) cleaned = cleaned.slice(cleaned.indexOf('\n', start) + 1);
  if (end >= 0) cleaned = cleaned.slice(0, end);
  return cleaned.trim();
};

/** Parse "Hesse, Hermann, 1877-1962" / "Jane Austen (1775-1817)" into name + death year. */
const parseCreator = (creator: unknown): { name: string; death_year?: number } => {
  const raw = Array.isArray(creator) ? String(creator[0] || '') : String(creator || '');
  const cleaned = raw.trim() || 'Autore Sconosciuto';
  const range = cleaned.match(/(\d{4})\s*[-–]\s*(\d{4})/);
  if (range) {
    return {
      name: cleaned.replace(/,??\s*\(?\d{4}\s*[-–]\s*\d{4}\)?/, '').replace(/\s+/g, ' ').trim() || cleaned,
      death_year: Number(range[2]),
    };
  }
  const deathOnly = cleaned.match(/died\s+(\d{4})/i);
  if (deathOnly) {
    return { name: cleaned, death_year: Number(deathOnly[1]) };
  }
  return { name: cleaned };
};

const extractGutenbergId = (identifier: string): number | null => {
  const gut = identifier.match(/(\d{2,7})gut$/i);
  if (gut) return Number(gut[1]);
  const pg = identifier.match(/^pg(\d{1,7})$/i);
  if (pg) return Number(pg[1]);
  return null;
};

type GutendexBook = {
  id: number;
  title: string;
  authors: Array<{ name: string; death_year?: number }>;
  languages: string[];
  copyright: boolean;
  formats: Record<string, string>;
  download_count?: number;
};

const toGutendexShape = (input: {
  id: number;
  title: string;
  creator?: unknown;
  identifier?: string;
}): GutendexBook => {
  const author = parseCreator(input.creator);
  const plain = `${PGLAF_MIRROR}/cache/epub/${input.id}/pg${input.id}.txt`;
  const cover = input.identifier
    ? `https://archive.org/services/img/${input.identifier}`
    : undefined;
  return {
    id: input.id,
    title: input.title,
    authors: [author],
    languages: [],
    copyright: false,
    formats: {
      'text/plain; charset=utf-8': plain,
      ...(cover ? { 'image/jpeg': cover } : {}),
    },
  };
};

const isPublicDomainInItaly = (book: GutendexBook) => {
  const authors = Array.isArray(book.authors) ? book.authors : [];
  return book.copyright === false
    && authors.length > 0
    && authors.every((author) =>
      typeof author.death_year === 'number' && author.death_year <= ITALY_PD_DEATH_YEAR_LIMIT()
    );
};

/** Preferred path while gutendex.com is Cloudflare-blocked from Vercel. */
const lookupDeathYear = async (authorName: string): Promise<number | undefined> => {
  const url = new URL('https://openlibrary.org/search/authors.json');
  url.searchParams.set('q', authorName);
  url.searchParams.set('limit', '1');
  const upstream = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!upstream.ok) return undefined;
  const data = await upstream.json() as { docs?: Array<{ death_date?: string; key?: string }> };
  const doc = data.docs?.[0];
  if (!doc) return undefined;
  const fromList = doc.death_date?.match(/(\d{4})/);
  if (fromList) return Number(fromList[1]);
  if (!doc.key) return undefined;
  const authorKey = doc.key.startsWith('/authors/') ? doc.key : `/authors/${doc.key}`;
  const detail = await fetch(`https://openlibrary.org${authorKey}.json`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!detail.ok) return undefined;
  const body = await detail.json() as { death_date?: string };
  const fromDetail = body.death_date?.match(/(\d{4})/);
  return fromDetail ? Number(fromDetail[1]) : undefined;
};

const enrichAuthors = async (books: GutendexBook[]) => {
  const cache = new Map<string, number | undefined>();
  for (const book of books) {
    const author = book.authors[0];
    if (!author || typeof author.death_year === 'number') continue;
    if (!cache.has(author.name)) {
      cache.set(author.name, await lookupDeathYear(author.name));
    }
    const deathYear = cache.get(author.name);
    if (typeof deathYear === 'number') author.death_year = deathYear;
  }
  return books;
};

const searchViaInternetArchive = async (query: string): Promise<GutendexBook[]> => {
  const url = new URL('https://archive.org/advancedsearch.php');
  url.searchParams.set('q', `collection:gutenberg AND (${query})`);
  url.searchParams.set('rows', '20');
  url.searchParams.set('page', '1');
  url.searchParams.set('output', 'json');
  url.searchParams.append('fl[]', 'identifier');
  url.searchParams.append('fl[]', 'title');
  url.searchParams.append('fl[]', 'creator');

  const upstream = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!upstream.ok) {
    throw new Error(`Internet Archive non disponibile (HTTP ${upstream.status}).`);
  }

  const data = await upstream.json() as {
    response?: { docs?: Array<{ identifier?: string; title?: string; creator?: unknown }> };
  };
  const docs = data.response?.docs || [];
  const seen = new Set<number>();
  const books: GutendexBook[] = [];

  for (const doc of docs) {
    if (!doc.identifier || !doc.title) continue;
    const id = extractGutenbergId(doc.identifier);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    books.push(toGutendexShape({
      id,
      title: doc.title,
      creator: doc.creator,
      identifier: doc.identifier,
    }));
  }

  return enrichAuthors(books);
};

const searchViaGutendex = async (query: string): Promise<GutendexBook[] | null> => {
  const upstream = await fetch(`https://gutendex.com/books/?search=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  const contentType = upstream.headers.get('content-type') || '';
  if (!upstream.ok || !contentType.includes('application/json')) return null;
  const data = await upstream.json();
  if (!Array.isArray(data.results)) return null;
  return data.results as GutendexBook[];
};

const lookupBookMeta = async (bookId: string): Promise<GutendexBook | null> => {
  const url = new URL('https://archive.org/advancedsearch.php');
  url.searchParams.set('q', `collection:gutenberg AND (identifier:${bookId}gut OR identifier:pg${bookId} OR identifier:*${bookId}gut)`);
  url.searchParams.set('rows', '5');
  url.searchParams.set('page', '1');
  url.searchParams.set('output', 'json');
  url.searchParams.append('fl[]', 'identifier');
  url.searchParams.append('fl[]', 'title');
  url.searchParams.append('fl[]', 'creator');

  const upstream = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!upstream.ok) return null;
  const data = await upstream.json() as {
    response?: { docs?: Array<{ identifier?: string; title?: string; creator?: unknown }> };
  };
  const doc = (data.response?.docs || []).find((item) => {
    if (!item.identifier) return false;
    return extractGutenbergId(item.identifier) === Number(bookId);
  });
  const base = !doc?.title || !doc.identifier
    ? toGutendexShape({ id: Number(bookId), title: `Project Gutenberg #${bookId}` })
    : toGutendexShape({
        id: Number(bookId),
        title: doc.title,
        creator: doc.creator,
        identifier: doc.identifier,
      });
  const [enriched] = await enrichAuthors([base]);
  return enriched;
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return sendJson(response, 405, { error: 'Metodo non consentito.' });
  }

  const requestUrl = new URL(request.url || '/', 'http://localhost');
  const search = requestUrl.searchParams.get('search');
  const bookId = requestUrl.searchParams.get('bookId');

  if (search !== null && bookId === null) {
    const query = search.trim();
    if (query.length < 3 || query.length > 200) {
      return sendJson(response, 400, { error: 'La ricerca deve contenere da 3 a 200 caratteri.' });
    }

    try {
      let results = await searchViaGutendex(query);
      let source = 'gutendex';
      if (!results) {
        results = await searchViaInternetArchive(query);
        source = 'internetarchive';
      }

      response.setHeader('Cache-Control', 'public, max-age=300');
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      return response.end(JSON.stringify({
        count: results.length,
        results,
        source,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Errore durante la ricerca su Project Gutenberg.';
      return sendJson(response, 502, { error: message });
    }
  }

  if (bookId !== null && search === null) {
    if (!/^\d{1,10}$/.test(bookId)) {
      return sendJson(response, 400, { error: 'Identificativo Project Gutenberg non valido.' });
    }

    try {
      const book = await lookupBookMeta(bookId);
      if (!book || !isPublicDomainInItaly(book)) {
        return sendJson(response, 403, { error: 'Quest’opera non risulta di pubblico dominio in Italia.' });
      }

      const textUrl = new URL(`${PGLAF_MIRROR}/cache/epub/${bookId}/pg${bookId}.txt`);
      const textResponse = await fetch(textUrl, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      });
      if (!textResponse.ok) {
        return sendJson(response, 502, {
          error: `Download da mirror Gutenberg non riuscito (HTTP ${textResponse.status}).`,
        });
      }

      let text = stripGutenbergBoilerplate(await readTextWithLimit(textResponse));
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
