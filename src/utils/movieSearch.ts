export type MovieMediaType = 'movie' | 'tv';

export interface WatchProvider {
  id: number;
  name: string;
  logoUrl: string | null;
}

export interface CinemaTitle {
  id: string;
  tmdbId?: number;
  mediaType: MovieMediaType;
  title: string;
  originalTitle?: string;
  overview: string;
  year: string | null;
  posterUrl: string | null;
  genres: string[];
  directors: string[];
  rating: number | null;
  providers: {
    flatrate: WatchProvider[];
    rent: WatchProvider[];
    buy: WatchProvider[];
    link?: string | null;
  };
  sample?: boolean;
}

export interface CinemaSearchResponse {
  results: CinemaTitle[];
  source: 'tmdb' | 'sample';
  attribution?: string;
  error?: string;
}

export const MovieSearchService = {
  search: async (
    query: string,
    kind: 'all' | 'documentary' = 'all'
  ): Promise<CinemaSearchResponse> => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    params.set('kind', kind);
    const response = await fetch(`/api/movies?${params.toString()}`);
    const data = (await response.json()) as CinemaSearchResponse & { error?: string };
    if (!response.ok) {
      return {
        results: [],
        source: 'sample',
        attribution: data.error || 'Ricerca cinema non disponibile.',
        error: data.error,
      };
    }
    return {
      results: Array.isArray(data.results) ? data.results : [],
      source: data.source === 'tmdb' ? 'tmdb' : 'sample',
      attribution: data.attribution,
    };
  },
};
