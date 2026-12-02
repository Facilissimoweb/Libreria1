import { Book } from '../types';
import { ApiKeyManager } from './apiKeys';

export interface ExternalBook extends Book {
  source: 'OpenLibrary' | 'ProjectGutenberg' | 'GoogleBooks' | 'Local' | 'InternetArchive' | 'Wikisource' | 'LiberLiber';
  externalUrl?: string;
  isbn?: string;
  downloadSource?: {
    provider: 'ProjectGutenberg' | 'Wikisource' | 'LiberLiber';
    url?: string;
    pageTitle?: string;
    license?: string;
    licenseUrl?: string;
  };
}

const pickIsbn = (...candidates: Array<string | undefined | null>) => {
  for (const value of candidates) {
    if (!value) continue;
    const cleaned = String(value).replace(/[^0-9Xx]/g, '');
    if (cleaned.length === 13 || cleaned.length === 10) return cleaned.toUpperCase();
  }
  return undefined;
};

const MAX_IMPORTED_TEXT_BYTES = 20 * 1024 * 1024;
const WIKISOURCE_API = 'https://it.wikisource.org/w/api.php';
const FALLBACK_COVER = 'https://images.unsplash.com/photo-1543004218-ee14110497f8?auto=format&fit=crop&q=80&w=300';

const assertTextSize = (text: string) => {
  if (new Blob([text]).size > MAX_IMPORTED_TEXT_BYTES) {
    throw new Error('Il testo supera il limite di importazione di 20 MB.');
  }
};

const queryWikisource = async (parameters: Record<string, string>) => {
  const url = new URL(WIKISOURCE_API);
  Object.entries({ ...parameters, format: 'json', origin: '*' }).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Wikisource non disponibile (HTTP ${response.status}).`);
  }
  return response.json();
};

const getWikisourceChapterText = (html: string) => {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const content = parsed.querySelector('.mw-parser-output') || parsed.body;
  content.querySelectorAll(
    'script, style, noscript, .quality-msg, .mw-editsection, .references, .mw-references-wrap, .ws-noexport, .catlinks, .navbox, .toc'
  ).forEach(element => element.remove());

  const blockTags = new Set(['BR', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'P', 'TR']);
  const collectText = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (!(node instanceof Element)) return '';

    const text = Array.from(node.childNodes).map(collectText).join('');
    return blockTags.has(node.tagName) ? `${text}\n` : text;
  };

  return collectText(content)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/**
 * Search books from metadata catalogs and sources that provide complete texts.
 */
export const BookSearchService = {

  /**
   * Search on Open Library (Used for metadata enrichment)
   */
  searchOpenLibrary: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      const response = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`);
      const data = await response.json();

      return data.docs.map((doc: any) => ({
        id: `ol-${doc.key.replace('/works/', '')}`,
        title: doc.title,
        author: doc.author_name ? doc.author_name[0] : 'Autore Sconosciuto',
        coverUrl: doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
          : 'https://images.unsplash.com/photo-1543004218-ee14110497f8?auto=format&fit=crop&q=80&w=300',
        category: 'Romanzi',
        description: doc.first_sentence ? doc.first_sentence[0] : `Un'opera affascinante catalogata in Open Library.`,
        source: 'OpenLibrary' as const,
        externalUrl: `https://openlibrary.org${doc.key}`,
        isbn: pickIsbn(doc.isbn?.[0], doc.isbn_13?.[0], doc.isbn_10?.[0]),
      }));
    } catch (error) {
      console.error("OpenLibrary search error:", error);
      return [];
    }
  },

  /**
   * Illustrated / picture books via Open Library subjects + Internet Archive texts.
   */
  searchIllustrated: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 2) return [];

    const openLibraryQuery = [
      `(${query})`,
      '(subject:"Illustrated books" OR subject:"Picture books" OR subject:"Libri illustrati" OR subject:illustration OR subject:"artists\' books")',
    ].join(' AND ');

    const [olSettled, iaSettled] = await Promise.allSettled([
      fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(openLibraryQuery)}&limit=12`
      ).then(async (response) => {
        if (!response.ok) throw new Error(`Open Library HTTP ${response.status}`);
        return response.json();
      }),
      fetch(
        `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
          `(${query}) AND mediatype:texts AND (subject:illustrated OR subject:"picture books" OR subject:"art catalog" OR subject:catalogue OR collection:americana OR collection:europeanlibraries)`
        )}&fl[]=identifier,title,creator,description,subject&rows=10&output=json`
      ).then(async (response) => {
        if (!response.ok) throw new Error(`Internet Archive HTTP ${response.status}`);
        return response.json();
      }),
    ]);

    const results: ExternalBook[] = [];

    if (olSettled.status === 'fulfilled') {
      const docs = Array.isArray(olSettled.value?.docs) ? olSettled.value.docs : [];
      for (const doc of docs) {
        results.push({
          id: `ol-ill-${String(doc.key || '').replace('/works/', '')}`,
          title: doc.title || 'Senza titolo',
          author: doc.author_name ? doc.author_name[0] : 'Autore sconosciuto',
          coverUrl: doc.cover_i
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
            : FALLBACK_COVER,
          category: 'Romanzi',
          description: doc.first_sentence
            ? (Array.isArray(doc.first_sentence) ? doc.first_sentence[0] : doc.first_sentence)
            : 'Libro illustrato / con apparato iconografico (Open Library).',
          source: 'OpenLibrary',
          externalUrl: `https://openlibrary.org${doc.key}`,
          isbn: pickIsbn(doc.isbn?.[0], doc.isbn_13?.[0], doc.isbn_10?.[0]),
          extraLabel: 'Illustrato',
        });
      }
    }

    if (iaSettled.status === 'fulfilled') {
      const docs = iaSettled.value?.response?.docs;
      if (Array.isArray(docs)) {
        for (const doc of docs) {
          results.push({
            id: `ia-ill-${doc.identifier}`,
            title: doc.title || 'Senza titolo',
            author: doc.creator
              ? (Array.isArray(doc.creator) ? doc.creator[0] : doc.creator)
              : 'Autore sconosciuto',
            coverUrl: `https://archive.org/services/img/${doc.identifier}`,
            category: 'Classici',
            description: doc.description
              ? (Array.isArray(doc.description)
                ? String(doc.description[0]).substring(0, 200)
                : String(doc.description).substring(0, 200))
              : 'Catalogo / volume illustrato da Internet Archive.',
            source: 'InternetArchive',
            externalUrl: `https://archive.org/details/${doc.identifier}`,
            extraLabel: 'Illustrato',
          });
        }
      }
    }

    return results;
  },

  /**
   * Search on Internet Archive
   */
  searchInternetArchive: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      // Search for books with full text available
      const response = await fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}+AND+mediatype:texts&fl[]=identifier,title,creator,description,subject&rows=10&output=json`);
      const data = await response.json();

      if (!data.response || !data.response.docs) return [];

      return data.response.docs.map((doc: any) => ({
        id: `ia-${doc.identifier}`,
        title: doc.title,
        author: doc.creator ? (Array.isArray(doc.creator) ? doc.creator[0] : doc.creator) : 'Autore Sconosciuto',
        coverUrl: `https://archive.org/services/img/${doc.identifier}`,
        category: 'Classici',
        description: doc.description ? (Array.isArray(doc.description) ? doc.description[0].substring(0, 200) : doc.description.substring(0, 200)) : 'Documento storico dall\'Internet Archive.',
        source: 'InternetArchive' as const,
        externalUrl: `https://archive.org/details/${doc.identifier}`
      }));
    } catch (error) {
      console.error("Internet Archive search error:", error);
      return [];
    }
  },

  /**
   * Search on Project Gutenberg (via Gutendex)
   */
  searchGutenberg: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      const response = await fetch(`/api/gutenberg?search=${encodeURIComponent(query)}`);
      if (!response.ok) return [];
      const data = await response.json();
      if (!Array.isArray(data?.results)) return [];

      return data.results.slice(0, 10).map((book: any) => {
        const authors = Array.isArray(book.authors) ? book.authors : [];
        const plainTextUrl = Object.entries(book.formats || {})
          .find(([format]) => format.startsWith('text/plain'))?.[1] as string | undefined;
        const publicDomainInItaly = book.copyright === false
          && authors.length > 0
          && authors.every((author: any) =>
            typeof author.death_year === 'number' && author.death_year <= new Date().getFullYear() - 71
          );

        return {
          id: `pg-${book.id}`,
          title: book.title,
          author: authors.length > 0 ? authors[0].name : 'Autore Sconosciuto',
          coverUrl: book.formats?.['image/jpeg'] || FALLBACK_COVER,
          category: 'Classici',
          description: `Testo dal Progetto Gutenberg. Lingue: ${book.languages?.join(', ') || 'Sconosciuta'}.`,
          source: 'ProjectGutenberg' as const,
          externalUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
          downloadSource: publicDomainInItaly && plainTextUrl
            ? { provider: 'ProjectGutenberg' as const, url: plainTextUrl }
            : undefined
        };
      });
    } catch {
      return [];
    }
  },

  searchWikisource: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      const data = await queryWikisource({
        action: 'query',
        list: 'search',
        srsearch: query,
        srnamespace: '0',
        srlimit: '20'
      });

      return (data.query?.search || [])
        .filter((result: any) => !result.title.includes('/') && !result.title.includes(':'))
        .map((result: any) => {
          const snippetText = document.createElement('textarea');
          snippetText.innerHTML = result.snippet.replace(/<[^>]*>/g, '');
          const snippet = snippetText.value;
          const author = snippet.match(/<dc:creator[^>]*>(.*?)<\/dc:creator>/i)?.[1]?.trim();

          if (!author) return null;

          return {
            id: `ws-${result.pageid}`,
            title: result.title,
            author,
            coverUrl: FALLBACK_COVER,
            category: 'Classici',
            description: 'Testo integrale disponibile su Wikisource. Consulta la fonte per edizione, licenza e attribuzione.',
            source: 'Wikisource' as const,
            externalUrl: `https://it.wikisource.org/wiki/${encodeURIComponent(result.title.replace(/ /g, '_'))}`,
            downloadSource: { provider: 'Wikisource' as const, pageTitle: result.title }
          };
        })
        .filter((book: ExternalBook | null): book is ExternalBook => book !== null)
        .slice(0, 8);
    } catch {
      return [];
    }
  },

  searchLiberLiber: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      const response = await fetch(`/api/liberliber?search=${encodeURIComponent(query)}`);
      if (!response.ok) return [];
      const data = await response.json() as {
        error?: string;
        results?: Array<{
          id: number;
          title: string;
          author: string;
          url: string;
          description: string;
          license: string;
          licenseUrl: string;
        }>;
      };

      if (!Array.isArray(data.results)) return [];

      return data.results.map((book) => ({
        id: `ll-${book.id}`,
        title: book.title,
        author: book.author,
        coverUrl: FALLBACK_COVER,
        category: 'Classici' as const,
        description: book.description,
        source: 'LiberLiber' as const,
        externalUrl: book.url,
        downloadSource: {
          provider: 'LiberLiber' as const,
          license: book.license,
          licenseUrl: book.licenseUrl,
        },
      }));
    } catch {
      return [];
    }
  },

  downloadText: async (book: ExternalBook): Promise<string> => {
    if (!book.downloadSource) {
      throw new Error('Per questa scheda non è disponibile un testo integrale scaricabile.');
    }

    if (book.downloadSource.provider === 'ProjectGutenberg') {
      const bookId = book.id.match(/^pg-(\d+)$/)?.[1];
      if (!bookId) throw new Error('Identificativo Project Gutenberg non valido.');

      const response = await fetch(`/api/gutenberg?bookId=${bookId}`);
      if (!response.ok) {
        const errorData = await response.json() as { error?: string };
        throw new Error(errorData.error || `Download da Project Gutenberg non riuscito (HTTP ${response.status}).`);
      }

      const text = (await response.text()).trim();
      if (!text) throw new Error('Il file scaricato da Project Gutenberg è vuoto.');
      assertTextSize(text);
      return text;
    }

    if (book.downloadSource.provider !== 'Wikisource') {
      throw new Error('Questa fonte fornisce un file PDF e non un testo semplice.');
    }

    const pageTitle = book.downloadSource.pageTitle!;
    const root = await queryWikisource({
      action: 'parse',
      page: pageTitle,
      prop: 'wikitext'
    });
    const wikitext = root.parse?.wikitext?.['*'] || '';
    const childPages = Array.from(
      wikitext.matchAll(/\{\{\s*testo\s*\|\s*\/([^|}]+)(?:\|[^}]*)?\}\}/gi),
      match => `${pageTitle}/${match[1].trim().replace(/_/g, ' ')}`
    );
    const pageTitles = childPages.length > 0 ? [...new Set(childPages)] : [pageTitle];

    if (pageTitles.length > 100) {
      throw new Error('L’opera contiene troppe sezioni per un’importazione sicura.');
    }

    const chapters: string[] = [];
    for (let index = 0; index < pageTitles.length; index += 4) {
      const batch = await Promise.all(pageTitles.slice(index, index + 4).map(async (title) => {
        const page = await queryWikisource({
          action: 'parse',
          page: title,
          prop: 'text'
        });
        const html = page.parse?.text?.['*'];
        if (!html) throw new Error(`Wikisource non ha restituito il testo per “${title}”.`);
        const text = getWikisourceChapterText(html);
        if (!text) throw new Error(`La sezione “${title}” non contiene testo importabile.`);
        return `${title === pageTitle ? '' : title.slice(pageTitle.length + 1)}\n\n${text}`;
      }));
      chapters.push(...batch);

      if (new Blob([chapters.join('\n\n')]).size > MAX_IMPORTED_TEXT_BYTES) {
        throw new Error('Il testo supera il limite di importazione di 20 MB.');
      }
    }

    return chapters.join('\n\n').trim();
  },

  downloadFile: async (book: ExternalBook): Promise<File> => {
    if (!book.downloadSource) {
      throw new Error('Per questa scheda non è disponibile un testo integrale scaricabile.');
    }

    const safeTitle = book.title.replace(/[<>:"/\\|?*\x00-\x1F]/g, '-').slice(0, 100) || 'libro';
    if (book.downloadSource.provider === 'LiberLiber') {
      const bookId = book.id.match(/^ll-(\d+)$/)?.[1];
      if (!bookId) throw new Error('Identificativo Liber Liber non valido.');

      const response = await fetch(`/api/liberliber?bookId=${bookId}`);
      if (!response.ok) {
        const errorData = await response.json() as { error?: string };
        throw new Error(errorData.error || `Download da Liber Liber non riuscito (HTTP ${response.status}).`);
      }

      const file = await response.blob();
      if (file.type !== 'application/pdf' || file.size === 0) {
        throw new Error('Liber Liber non ha restituito un PDF valido.');
      }
      if (file.size > MAX_IMPORTED_TEXT_BYTES) {
        throw new Error('Il PDF supera il limite di importazione di 20 MB.');
      }
      return new File([file], `${safeTitle}.pdf`, { type: 'application/pdf' });
    }

    const text = await BookSearchService.downloadText(book);
    return new File([text], `${safeTitle}.txt`, { type: 'text/plain;charset=utf-8' });
  },

  /**
   * Search on Google Books (General Fallback)
   */
  searchGoogleBooks: async (query: string): Promise<ExternalBook[]> => {
    if (!query || query.length < 3) return [];

    try {
      console.log(`[GoogleBooks] Searching for: ${query}`);
      const apiKey = ApiKeyManager.get('GOOGLE_BOOKS_API_KEY');
      const keyQuery = apiKey ? `&key=${apiKey}` : '';

      const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=15${keyQuery}`);
      const data = await response.json();

      if (!data.items) return [];

      console.log(`[GoogleBooks] Found ${data.items.length} items`);

      return data.items.map((item: any) => {
        const info = item.volumeInfo;
        const industry = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
        const isbn13 = industry.find((entry: any) => entry.type === 'ISBN_13')?.identifier;
        const isbn10 = industry.find((entry: any) => entry.type === 'ISBN_10')?.identifier;
        return {
          id: `gb-${item.id}`,
          title: info.title,
          author: info.authors ? info.authors[0] : 'Autore Sconosciuto',
          coverUrl: info.imageLinks?.thumbnail?.replace('http:', 'https:') || 'https://images.unsplash.com/photo-1543004218-ee14110497f8?auto=format&fit=crop&q=80&w=300',
          category: info.categories ? info.categories[0] : 'Romanzi',
          description: info.description ? (info.description.substring(0, 200) + '...') : 'Nessuna descrizione disponibile.',
          source: 'GoogleBooks' as const,
          externalUrl: info.infoLink,
          isbn: pickIsbn(isbn13, isbn10),
        };
      });
    } catch (error) {
      console.error("Google Books search error:", error);
      return [];
    }
  },

  /**
   * Best-effort ISBN / commerce metadata for buy links on Italian retailers.
   */
  lookupCommerceMeta: async (title: string, author: string): Promise<{ isbn?: string }> => {
    const query = `${title} ${author}`.trim();
    if (query.length < 3) return {};

    const [olResults, gbResults] = await Promise.all([
      BookSearchService.searchOpenLibrary(query).catch(() => []),
      BookSearchService.searchGoogleBooks(query).catch(() => []),
    ]);

    const ranked = [...olResults, ...gbResults].sort((a, b) => {
      const score = (book: ExternalBook) => {
        const titleLower = book.title.toLowerCase();
        const wantTitle = title.toLowerCase();
        let value = 0;
        if (titleLower === wantTitle) value += 8;
        else if (titleLower.includes(wantTitle.slice(0, Math.min(12, wantTitle.length)))) value += 4;
        if (book.isbn) value += 3;
        return value;
      };
      return score(b) - score(a);
    });

    return { isbn: ranked.find((book) => book.isbn)?.isbn };
  },

  /**
   * Resolve a curated home suggestion against real catalogs.
   * Prefers downloadable full-text sources, then falls back to metadata catalogs.
   */
  resolveSuggestion: async (title: string, author: string): Promise<ExternalBook[]> => {
    const query = `${title} ${author}`.trim();
    if (query.length < 3) return [];

    const scoreMatch = (book: ExternalBook) => {
      const titleLower = book.title.toLowerCase();
      const authorLower = book.author.toLowerCase();
      const wantTitle = title.toLowerCase();
      const wantAuthor = author.toLowerCase();
      const authorToken = wantAuthor.split(/\s+/).filter(Boolean).pop() || wantAuthor;

      let score = 0;
      if (titleLower === wantTitle) score += 12;
      else if (titleLower.includes(wantTitle.slice(0, Math.min(12, wantTitle.length)))) score += 6;
      if (authorLower.includes(authorToken)) score += 4;
      if (book.downloadSource) score += 10;
      if (book.isbn) score += 1;
      return score;
    };

    const dedupe = (books: ExternalBook[]) => {
      const seen = new Set<string>();
      return books.filter((book) => {
        const key = `${book.title.toLowerCase().trim()}|${book.author.toLowerCase().trim()}|${book.source}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };

    const withIsbn = async (books: ExternalBook[]) => {
      if (books.some((book) => book.isbn)) {
        return books.map((book) => book);
      }
      const meta = await BookSearchService.lookupCommerceMeta(title, author);
      if (!meta.isbn) return books;
      return books.map((book, index) => (index === 0 ? { ...book, isbn: meta.isbn } : book));
    };

    const downloadableSettled = await Promise.allSettled([
      BookSearchService.searchWikisource(query),
      BookSearchService.searchGutenberg(query),
      BookSearchService.searchLiberLiber(query),
    ]);
    const downloadable = dedupe(
      downloadableSettled.flatMap((result) => {
        if (result.status === 'fulfilled') return result.value.filter((book) => book.downloadSource);
        return [];
      })
    ).sort((a, b) => scoreMatch(b) - scoreMatch(a));

    if (downloadable.length > 0) return withIsbn(downloadable);

    // Metadata catalogs (Open Library / Google Books / Archive) — soft-fail per source
    const catalog = await BookSearchService.unifiedSearch(query);
    return withIsbn(dedupe(catalog).sort((a, b) => scoreMatch(b) - scoreMatch(a)));
  },

  /**
   * Combined search - Enhanced hierarchy and metadata enrichment
   */
  unifiedSearch: async (query: string): Promise<ExternalBook[]> => {
    const searchPromises = [
      BookSearchService.searchWikisource(query).catch(() => []),
      BookSearchService.searchLiberLiber(query).catch(() => []),
      BookSearchService.searchInternetArchive(query).catch(() => []),
      BookSearchService.searchGutenberg(query).catch(() => []),
      BookSearchService.searchGoogleBooks(query).catch(() => []),
      BookSearchService.searchOpenLibrary(query).catch(() => []),
    ];

    const resultsArray = await Promise.all(searchPromises);
    const [wikiResults, liberLiberResults, iaResults, pgResults, gbResults, olResults] = resultsArray;

    const primaryResults = [...wikiResults, ...liberLiberResults, ...iaResults, ...pgResults, ...gbResults];

    // Filter duplicates
    const seen = new Set();
    const uniqueResults = primaryResults.filter(book => {
      const key = `${book.title.toLowerCase().trim()}|${book.author.toLowerCase().trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Enrichment: Use OpenLibrary to fill missing descriptions / ISBN
    const finalResults = uniqueResults.map(book => {
      const enrichment = olResults.find(ol =>
        ol.title.toLowerCase().includes(book.title.toLowerCase().substring(0, 10))
      );

      let next = book;
      if ((!book.description || book.description.length <= 50) && enrichment?.description) {
        next = { ...next, description: enrichment.description };
      }
      if (!next.isbn && enrichment?.isbn) {
        next = { ...next, isbn: enrichment.isbn };
      }
      return next;
    });

    return finalResults;
  }
};
