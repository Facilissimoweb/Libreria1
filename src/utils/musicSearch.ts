export type MusicKind = 'album' | 'artist' | 'recording';

export interface MusicLink {
  id: string;
  label: string;
  url: string;
}

export interface MusicTitle {
  id: string;
  mbid?: string;
  kind: MusicKind;
  title: string;
  artist: string;
  year: string | null;
  type: string | null;
  coverUrl: string | null;
  previewUrl: string | null;
  externalUrl: string;
  links: MusicLink[];
  source: 'musicbrainz' | 'deezer' | 'sample';
  sample?: boolean;
}

export interface MusicSearchResponse {
  results: MusicTitle[];
  source: 'musicbrainz' | 'sample';
  attribution?: string;
  error?: string;
}

export const MusicSearchService = {
  search: async (
    query: string,
    kind: 'album' | 'artist' = 'album'
  ): Promise<MusicSearchResponse> => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    params.set('kind', kind);
    const response = await fetch(`/api/music?${params.toString()}`);
    const data = (await response.json()) as MusicSearchResponse & { error?: string };
    if (!response.ok) {
      return {
        results: [],
        source: 'sample',
        attribution: data.error || 'Ricerca musicale non disponibile.',
        error: data.error,
      };
    }
    return {
      results: Array.isArray(data.results) ? data.results : [],
      source: data.source === 'musicbrainz' ? 'musicbrainz' : 'sample',
      attribution: data.attribution,
      error: data.error,
    };
  },
};
