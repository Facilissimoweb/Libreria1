export type BuyRetailerId = 'mondadori' | 'ibs' | 'feltrinelli' | 'amazon';

export interface BuyLink {
  id: BuyRetailerId;
  label: string;
  url: string;
  hint: string;
}

export interface BuyLinkInput {
  title: string;
  author?: string;
  isbn?: string | null;
}

const normalizeIsbn = (value?: string | null) => {
  if (!value) return null;
  const cleaned = value.replace(/[^0-9Xx]/g, '');
  if (cleaned.length === 13 || cleaned.length === 10) return cleaned.toUpperCase();
  return null;
};

const textQuery = ({ title, author }: BuyLinkInput) =>
  [title, author].filter(Boolean).join(' ').trim();

/**
 * Deep links to Italian commercial catalogs.
 * These open the retailer's search (or ISBN lookup) so the reader can check
 * whether a paper/ebook edition is available to buy. No affiliate APIs required.
 */
export const getBuyLinks = (input: BuyLinkInput): BuyLink[] => {
  const isbn = normalizeIsbn(input.isbn);
  const text = textQuery(input);
  // Prefer title+author: ISBN-only often points at a foreign/wrong edition.
  // Keep ISBN alone only when title is missing.
  const q = text || isbn;
  if (!q) return [];

  const encoded = encodeURIComponent(q);
  const hint = text ? (isbn ? 'Ricerca per titolo (ISBN noto)' : 'Ricerca per titolo') : 'Ricerca per ISBN';

  // New Mondadori Spartacus storefront reads the search term from ?query=
  // (path-only /search/:query shows "undefined" / 0 results in the browser).
  const mondadoriUrl = `https://www.mondadoristore.it/search?query=${encoded}`;

  return [
    {
      id: 'mondadori',
      label: 'Mondadori Store',
      url: mondadoriUrl,
      hint,
    },
    {
      id: 'ibs',
      label: 'IBS',
      // Trailing slash after /search/ is blocked by IBS CDN ("Access Denied").
      // No-slash /search?query= matches what works in a real browser.
      url: `https://www.ibs.it/search?query=${encoded}`,
      hint,
    },
    {
      id: 'feltrinelli',
      label: 'Feltrinelli',
      url: `https://www.lafeltrinelli.it/search?query=${encoded}`,
      hint,
    },
    {
      id: 'amazon',
      label: 'Amazon',
      url: isbn
        ? `https://www.amazon.it/s?k=${encodeURIComponent(isbn)}&i=stripbooks`
        : `https://www.amazon.it/s?k=${encoded}&i=stripbooks`,
      hint: isbn ? 'Ricerca per ISBN' : hint,
    },
  ];
};
