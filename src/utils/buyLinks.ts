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

const searchQuery = ({ title, author, isbn }: BuyLinkInput) => {
  const normalizedIsbn = normalizeIsbn(isbn);
  if (normalizedIsbn) return normalizedIsbn;
  return [title, author].filter(Boolean).join(' ').trim();
};

/**
 * Deep links to Italian commercial catalogs.
 * These open the retailer's search (or ISBN lookup) so the reader can check
 * whether a paper/ebook edition is available to buy. No affiliate APIs required.
 */
export const getBuyLinks = (input: BuyLinkInput): BuyLink[] => {
  const q = searchQuery(input);
  if (!q) return [];

  const encoded = encodeURIComponent(q);
  const isbn = normalizeIsbn(input.isbn);

  const hint = isbn ? 'Ricerca per ISBN' : 'Ricerca per titolo';

  return [
    {
      id: 'mondadori',
      label: 'Mondadori Store',
      url: `https://www.mondadoristore.it/search/?q=${encoded}`,
      hint,
    },
    {
      id: 'ibs',
      label: 'IBS',
      // /ser/serp/ is the old catalog path and now 404s; current search is /search/?query=
      url: `https://www.ibs.it/search/?query=${encoded}`,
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
      url: `https://www.amazon.it/s?k=${encoded}&i=stripbooks`,
      hint,
    },
  ];
};
