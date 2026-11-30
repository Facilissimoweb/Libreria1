import type { IncomingMessage, ServerResponse } from 'node:http';

const LIBERLIBER_ORIGIN = 'https://liberliber.it';
const LIBERLIBER_DOWNLOAD_ORIGIN = 'https://www.liberliber.eu';
const MAX_PAGE_BYTES = 1024 * 1024;
const MAX_DOWNLOAD_BYTES = 4 * 1024 * 1024;
const MAX_SEARCH_RESULTS = 10;
const USER_AGENT = 'Ru-Libreria/1.0 open-license book importer';

interface SearchResult {
  id: number;
  title: string;
  url: string;
  subtype: string;
}

interface LiberLiberPage {
  id: number;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt?: { rendered: string };
}

interface PageBook {
  id: number;
  title: string;
  author: string;
  url: string;
  description: string;
  license: string;
  licenseUrl: string;
}

const isSearchResult = (value: unknown): value is SearchResult => {
  if (typeof value !== 'object' || value === null) return false;
  const result = value as Record<string, unknown>;
  return Number.isSafeInteger(result.id)
    && typeof result.title === 'string'
    && typeof result.url === 'string'
    && result.subtype === 'page';
};

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

const readTextWithLimit = async (upstream: Response, maxBytes: number) => {
  const declaredLength = Number(upstream.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    await upstream.body?.cancel();
    throw new Error('La pagina Liber Liber supera il limite di lettura previsto.');
  }
  if (!upstream.body) throw new Error('Liber Liber non ha restituito una risposta leggibile.');

  const reader = upstream.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error('La pagina Liber Liber supera il limite di lettura previsto.');
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
};

const readBytesWithLimit = async (upstream: Response, maxBytes: number) => {
  const declaredLength = Number(upstream.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    await upstream.body?.cancel();
    throw new Error('Il PDF supera il limite di trasferimento di 4 MB previsto per Liber Liber.');
  }
  if (!upstream.body) throw new Error('Liber Liber non ha restituito un file leggibile.');

  const reader = upstream.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error('Il PDF supera il limite di trasferimento di 4 MB previsto per Liber Liber.');
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
};

const decodeHtml = (value: string) => value.replace(
  /&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,
  (entity, code: string) => {
    if (code[0] === '#') {
      const number = code[1]?.toLowerCase() === 'x'
        ? Number.parseInt(code.slice(2), 16)
        : Number.parseInt(code.slice(1), 10);
      return Number.isInteger(number) && number >= 0 && number <= 0x10ffff
        ? String.fromCodePoint(number)
        : entity;
    }
    const namedEntities: Record<string, string> = {
      amp: '&',
      lt: '<',
      gt: '>',
      quot: '"',
      apos: "'",
      nbsp: ' '
    };
    return namedEntities[code.toLowerCase()] || entity;
  }
);

const stripHtml = (html: string) => decodeHtml(
  html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
).replace(/\s+/g, ' ').trim();

const getLinks = (html: string) => Array.from(
  html.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi),
  match => ({
    href: decodeHtml(match[2]),
    text: stripHtml(match[3])
  })
);

const getLicense = (html: string) => {
  const match = html.match(
    /https?:\/\/(?:www\.)?creativecommons\.org\/(?:licenses\/by(?:-(?:nc|sa|nd)){0,2}\/(?:2\.0|2\.5|3\.0|4\.0)|publicdomain\/(?:mark|zero)\/1\.0)\/?/i
  );
  if (!match) return null;

  const licenseUrl = match[0].replace(/&amp;/gi, '&');
  const publicDomain = licenseUrl.match(/publicdomain\/(mark|zero)\/1\.0/i);
  if (publicDomain) {
    return {
      url: licenseUrl,
      label: publicDomain[1].toLowerCase() === 'zero' ? 'CC0 1.0' : 'Pubblico dominio (CC BY 1.0)'
    };
  }

  const license = licenseUrl.match(/licenses\/(by(?:-(?:nc|sa|nd)){0,2})\/(2\.0|2\.5|3\.0|4\.0)/i);
  if (!license) return null;
  return { url: licenseUrl, label: `CC ${license[1].toUpperCase()} ${license[2]}` };
};

const getDownloadUrl = (page: LiberLiberPage) => {
  for (const link of getLinks(page.content.rendered)) {
    try {
      const url = new URL(link.href, LIBERLIBER_ORIGIN);
      if (url.protocol !== 'https:') continue;

      if (
        url.hostname === 'liberliber.it'
        && url.pathname === '/opere/download/'
        && url.searchParams.get('op') === String(page.id)
        && url.searchParams.get('type') === 'opera_url_pdf'
      ) {
        return url.toString();
      }

      if (
        url.hostname === 'www.liberliber.eu'
        && url.pathname.toLowerCase().endsWith('.pdf')
      ) {
        return url.toString();
      }
    } catch {
      continue;
    }
  }
  return null;
};

const getPageBook = (page: LiberLiberPage): PageBook | null => {
  const license = getLicense(page.content.rendered);
  const downloadUrl = getDownloadUrl(page);
  if (!license || !downloadUrl) return null;

  let pageUrl: URL;
  try {
    pageUrl = new URL(page.link);
  } catch {
    return null;
  }
  if (pageUrl.origin !== LIBERLIBER_ORIGIN) return null;

  const pagePath = pageUrl.pathname.split('/').filter(Boolean);
  const authorPath = `/${pagePath.slice(0, -1).join('/')}/`;
  const authorLinks = getLinks(page.content.rendered).filter(link => {
    try {
      const url = new URL(link.href, LIBERLIBER_ORIGIN);
      return url.hostname === 'liberliber.it'
        && url.pathname.split('/').filter(Boolean).length === 3
        && url.pathname.startsWith('/autori/');
    } catch {
      return false;
    }
  });
  const authorLink = authorLinks.find(link => new URL(link.href, LIBERLIBER_ORIGIN).pathname === authorPath)
    || authorLinks.find(link => link.text.length > 3);

  const title = stripHtml(page.title.rendered);
  const description = stripHtml(page.excerpt?.rendered || page.content.rendered);
  return {
    id: page.id,
    title,
    author: authorLink?.text || 'Autore non indicato',
    url: pageUrl.toString(),
    description: description.slice(0, 240) || 'Opera disponibile su Liber Liber.',
    license: license.label,
    licenseUrl: license.url
  };
};

/**
 * Liber Liber sits behind Cloudflare. When the direct WP JSON call is challenged,
 * fall back to a plain-text reader proxy and extract the JSON payload.
 */
const fetchLiberLiberJson = async (targetUrl: string): Promise<{ status: number; data: unknown }> => {
  const headers = { 'User-Agent': USER_AGENT, Accept: 'application/json' };
  const direct = await fetch(targetUrl, { headers });
  const contentType = direct.headers.get('content-type') || '';
  if (direct.ok && contentType.includes('application/json')) {
    return {
      status: direct.status,
      data: JSON.parse(await readTextWithLimit(direct, MAX_PAGE_BYTES)),
    };
  }
  if (direct.status === 404) {
    return { status: 404, data: null };
  }

  const proxy = await fetch(`https://r.jina.ai/${targetUrl}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain' },
  });
  if (!proxy.ok) {
    throw new Error(`Liber Liber non raggiungibile (HTTP ${direct.status}/${proxy.status}).`);
  }
  const text = await readTextWithLimit(proxy, MAX_PAGE_BYTES);
  const jsonMatch = text.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
  if (!jsonMatch) {
    throw new Error('Liber Liber non ha restituito JSON leggibile tramite il canale di riserva.');
  }
  return { status: 200, data: JSON.parse(jsonMatch[1]) };
};

const getPage = async (id: number): Promise<LiberLiberPage | null> => {
  const url = new URL(`/wp-json/wp/v2/pages/${id}`, LIBERLIBER_ORIGIN);
  url.searchParams.set('_fields', 'id,title,link,content,excerpt');
  const { status, data } = await fetchLiberLiberJson(url.toString());
  if (status === 404 || data === null) return null;
  return data as LiberLiberPage;
};

const isLiberLiberPdfUrl = (url: URL) =>
  url.protocol === 'https:'
  && url.hostname === 'www.liberliber.eu'
  && url.pathname.toLowerCase().endsWith('.pdf');

const findPdfUrl = (html: string) => {
  for (const link of getLinks(html)) {
    try {
      const url = new URL(link.href, LIBERLIBER_DOWNLOAD_ORIGIN);
      if (isLiberLiberPdfUrl(url)) return url;

      // Gateway: /etext/openalexandria/download.php?path=https://www.liberliber.eu/...pdf
      const nested = url.searchParams.get('path');
      if (nested) {
        const nestedUrl = new URL(nested);
        if (isLiberLiberPdfUrl(nestedUrl)) return nestedUrl;
      }
    } catch {
      continue;
    }
  }
  return null;
};

/** Pull a direct liberliber.eu PDF URL from HTML or reader-proxy text. */
const extractPdfUrlFromText = (text: string): URL | null => {
  const fromHtml = findPdfUrl(text);
  if (fromHtml) return fromHtml;

  const pathParam = text.match(
    /path=(https?:\/\/www\.liberliber\.eu\/[^\s"'<>\\]+?\.pdf)/i
  );
  if (pathParam) {
    try {
      return new URL(pathParam[1]);
    } catch {
      /* continue */
    }
  }

  const direct = text.match(/https?:\/\/www\.liberliber\.eu\/[^\s"'<>\\]+?\.pdf/i);
  if (direct) {
    try {
      return new URL(direct[0]);
    } catch {
      return null;
    }
  }
  return null;
};

/**
 * liberliber.it/opere/download is Cloudflare-blocked from Vercel.
 * Resolve the real www.liberliber.eu PDF URL (that host serves files without the challenge).
 */
const resolvePdfUrl = async (downloadUrl: string): Promise<URL | null> => {
  const parsed = new URL(downloadUrl);
  if (isLiberLiberPdfUrl(parsed)) return parsed;

  const tryParseBody = async (upstream: Response) => {
    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok) return null;
    if (contentType.includes('application/pdf')) return parsed;
    const text = await readTextWithLimit(upstream, MAX_PAGE_BYTES);
    if (text.includes('Just a moment')) return null;
    return extractPdfUrlFromText(text);
  };

  try {
    const upstream = await fetch(parsed, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,*/*' },
      redirect: 'follow',
    });
    const found = await tryParseBody(upstream);
    if (found) return found;
  } catch {
    /* fall through to proxy */
  }

  const proxy = await fetch(`https://r.jina.ai/${downloadUrl}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain' },
  });
  if (!proxy.ok) {
    throw new Error(`Link PDF Liber Liber non disponibile (HTTP ${proxy.status}).`);
  }
  return extractPdfUrlFromText(await readTextWithLimit(proxy, MAX_PAGE_BYTES));
};

const downloadPdf = async (url: URL) => {
  let target = url;
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    if (
      target.protocol !== 'https:'
      || target.hostname !== 'www.liberliber.eu'
      || !target.pathname.toLowerCase().endsWith('.pdf')
    ) {
      throw new Error('Liber Liber ha restituito un indirizzo PDF non valido.');
    }

    const upstream = await fetch(target, {
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'manual'
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get('location');
      if (!location || redirectCount === 3) {
        throw new Error('Il server del PDF ha restituito un reindirizzamento non valido.');
      }
      target = new URL(location, target);
      continue;
    }
    if (!upstream.ok) {
      throw new Error(`Download PDF da Liber Liber non riuscito (HTTP ${upstream.status}).`);
    }

    const bytes = await readBytesWithLimit(upstream, MAX_DOWNLOAD_BYTES);
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
      throw new Error('Il file ricevuto da Liber Liber non è un PDF valido.');
    }
    return bytes;
  }

  throw new Error('Troppi reindirizzamenti durante il download da Liber Liber.');
};

const searchBooks = async (query: string) => {
  const searchUrl = new URL('/wp-json/wp/v2/search', LIBERLIBER_ORIGIN);
  searchUrl.searchParams.set('search', query);
  searchUrl.searchParams.set('per_page', String(MAX_SEARCH_RESULTS));
  searchUrl.searchParams.set('subtype', 'page');
  searchUrl.searchParams.set('_fields', 'id,title,url,subtype');

  const { data } = await fetchLiberLiberJson(searchUrl.toString());
  if (!Array.isArray(data)) {
    throw new Error('Liber Liber ha restituito risultati di ricerca non validi.');
  }
  const searchResults = data.filter(isSearchResult);
  if (searchResults.length !== data.length) {
    throw new Error('Liber Liber ha restituito risultati di ricerca non validi.');
  }
  const books: PageBook[] = [];

  for (let index = 0; index < searchResults.length; index += 4) {
    const batch = await Promise.all(searchResults.slice(index, index + 4).map(async (result) => {
      const page = await getPage(result.id);
      return page ? getPageBook(page) : null;
    }));
    books.push(...batch.filter((book): book is PageBook => book !== null));
  }

  return books;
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
      const results = await searchBooks(query);
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'public, max-age=300');
      return response.end(JSON.stringify({ results }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Errore durante la ricerca su Liber Liber.';
      return sendJson(response, 502, { error: message });
    }
  }

  if (bookId !== null && search === null) {
    if (!/^\d{1,10}$/.test(bookId)) {
      return sendJson(response, 400, { error: 'Identificativo Liber Liber non valido.' });
    }

    try {
      const page = await getPage(Number(bookId));
      const book = page ? getPageBook(page) : null;
      if (!page || !book) {
        return sendJson(response, 403, { error: 'L’opera non espone un download PDF con licenza libera verificabile.' });
      }

      const downloadUrl = getDownloadUrl(page);
      if (!downloadUrl) {
        return sendJson(response, 404, { error: 'Liber Liber non offre un PDF scaricabile per quest’opera.' });
      }

      const pdfUrl = await resolvePdfUrl(downloadUrl);
      if (!pdfUrl) {
        return sendJson(response, 404, { error: 'Liber Liber non ha restituito un collegamento PDF valido.' });
      }

      const bytes = await downloadPdf(pdfUrl);
      response.statusCode = 200;
      response.setHeader('Content-Type', 'application/pdf');
      response.setHeader('Content-Length', bytes.byteLength);
      response.setHeader('Content-Disposition', `attachment; filename="liberliber-${book.id}.pdf"`);
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Cache-Control', 'private, no-store');
      return response.end(Buffer.from(bytes));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Errore durante il download da Liber Liber.';
      return sendJson(response, 502, { error: message });
    }
  }

  return sendJson(response, 400, { error: 'Specificare una ricerca o un identificativo Liber Liber.' });
}
