export interface ArtWork {
  id: string;
  title: string;
  artist: string;
  date: string | null;
  medium: string | null;
  museum: string;
  place: string | null;
  imageUrl: string | null;
  externalUrl: string;
  license: string | null;
  source: 'met' | 'aic' | 'europeana' | 'sample';
}

export interface ArtSearchResponse {
  results: ArtWork[];
  source: 'live' | 'sample';
  attribution?: string;
  error?: string;
}

export const ArtSearchService = {
  search: async (query: string): Promise<ArtSearchResponse> => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    const response = await fetch(`/api/art?${params.toString()}`);
    const data = (await response.json()) as ArtSearchResponse & { error?: string };
    if (!response.ok) {
      return {
        results: [],
        source: 'sample',
        attribution: data.error || 'Ricerca arte non disponibile.',
        error: data.error,
      };
    }
    return {
      results: Array.isArray(data.results) ? data.results : [],
      source: data.source === 'live' ? 'live' : 'sample',
      attribution: data.attribution,
    };
  },
};
