import type { IncomingMessage, ServerResponse } from 'node:http';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const DOC_GENRE_ID = 99;
const USER_AGENT = 'Ru-Libreria/1.0 cinema search';

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

const SAMPLE_TITLES = [
  {
    id: 'movie-496243',
    mediaType: 'movie' as const,
    title: 'Parasite',
    originalTitle: '기생충',
    overview:
      'La famiglia Kim, in difficoltà economiche, si infiltra una a una nella vita degli Park, ricchi e ingenui. Satira sociale pungente sul classismo.',
    year: '2019',
    posterUrl: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    genres: ['Dramma', 'Thriller', 'Commedia'],
    directors: ['Bong Joon-ho'],
    rating: 8.5,
    providers: {
      flatrate: [{ id: 8, name: 'Netflix', logoUrl: null }],
      rent: [{ id: 2, name: 'Apple TV', logoUrl: null }],
      buy: [{ id: 2, name: 'Apple TV', logoUrl: null }],
    },
    sample: true,
  },
  {
    id: 'movie-157336',
    mediaType: 'movie' as const,
    title: 'Interstellar',
    originalTitle: 'Interstellar',
    overview:
      'Un gruppo di esploratori viaggia attraverso un wormhole nello spazio alla ricerca di un nuovo pianeta abitabile per l’umanità.',
    year: '2014',
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    genres: ['Avventura', 'Dramma', 'Fantascienza'],
    directors: ['Christopher Nolan'],
    rating: 8.4,
    providers: {
      flatrate: [{ id: 119, name: 'Amazon Prime Video', logoUrl: null }],
      rent: [{ id: 2, name: 'Apple TV', logoUrl: null }],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-155',
    mediaType: 'movie' as const,
    title: 'Il cavaliere oscuro',
    originalTitle: 'The Dark Knight',
    overview:
      'Batman, Gordon e Harvey Dent affrontano il Joker, un criminale anarchico che sconvolge Gotham e mette alla prova i limiti dell’eroismo.',
    year: '2008',
    posterUrl: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    genres: ['Dramma', 'Azione', 'Crime'],
    directors: ['Christopher Nolan'],
    rating: 8.5,
    providers: {
      flatrate: [{ id: 8, name: 'Netflix', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-872585',
    mediaType: 'movie' as const,
    title: 'Oppenheimer',
    originalTitle: 'Oppenheimer',
    overview:
      'La storia di J. Robert Oppenheimer e del Progetto Manhattan: scienza, potere e il peso morale della bomba atomica.',
    year: '2023',
    posterUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    genres: ['Dramma', 'Storia'],
    directors: ['Christopher Nolan'],
    rating: 8.1,
    providers: {
      flatrate: [{ id: 337, name: 'Disney+', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-314365',
    mediaType: 'movie' as const,
    title: 'Spotlight',
    originalTitle: 'Spotlight',
    overview:
      'Il team investigativo del Boston Globe svela gli abusi nella Chiesa cattolica: giornalismo d’inchiesta e responsabilità collettiva.',
    year: '2015',
    posterUrl: 'https://upload.wikimedia.org/wikipedia/en/f/f3/Spotlight_%28film%29_poster.jpg',
    genres: ['Dramma', 'Storia', 'Thriller'],
    directors: ['Tom McCarthy'],
    rating: 8.1,
    providers: {
      flatrate: [{ id: 8, name: 'Netflix', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-313369',
    mediaType: 'movie' as const,
    title: 'La La Land',
    originalTitle: 'La La Land',
    overview:
      'Una aspirante attrice e un pianista jazz inseguono i propri sogni a Los Angeles, tra musica, amore e compromessi.',
    year: '2016',
    posterUrl: 'https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg',
    genres: ['Commedia', 'Dramma', 'Romance'],
    directors: ['Damien Chazelle'],
    rating: 7.9,
    providers: {
      flatrate: [{ id: 119, name: 'Amazon Prime Video', logoUrl: null }],
      rent: [{ id: 2, name: 'Apple TV', logoUrl: null }],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-27205',
    mediaType: 'movie' as const,
    title: 'Inception',
    originalTitle: 'Inception',
    overview:
      'Un ladro specializzato nel rubare segreti dal subconscio durante i sogni riceve l’incarico inverso: piantare un’idea.',
    year: '2010',
    posterUrl: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
    genres: ['Azione', 'Fantascienza', 'Avventura'],
    directors: ['Christopher Nolan'],
    rating: 8.4,
    providers: {
      flatrate: [{ id: 8, name: 'Netflix', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
];

type Provider = { id: number; name: string; logoUrl: string | null };

type RegionProviders = {
  country: string;
  label: string;
  flatrate: Provider[];
  rent: Provider[];
  buy: Provider[];
  link: string | null;
};

type YoutubeVideo = {
  id: string;
  name: string;
  type: string;
  official: boolean;
  url: string;
};

type ExternalWatchLink = {
  id: string;
  label: string;
  url: string;
  hint: string;
};

/** Italy first, then major foreign catalogs (JustWatch via TMDB). */
const WATCH_REGIONS: { code: string; label: string }[] = [
  { code: 'IT', label: 'Italia' },
  { code: 'US', label: 'USA' },
  { code: 'GB', label: 'Regno Unito' },
  { code: 'FR', label: 'Francia' },
  { code: 'DE', label: 'Germania' },
  { code: 'ES', label: 'Spagna' },
];

const mapProviders = (group: any[] | undefined): Provider[] => {
  if (!Array.isArray(group)) return [];
  return group.slice(0, 8).map((item) => ({
    id: Number(item.provider_id) || 0,
    name: String(item.provider_name || 'Piattaforma'),
    logoUrl: item.logo_path ? `${TMDB_IMG}${item.logo_path}` : null,
  }));
};

const emptyRegionProviders = (): RegionProviders[] =>
  WATCH_REGIONS.map((region) => ({
    country: region.code,
    label: region.label,
    flatrate: [],
    rent: [],
    buy: [],
    link: null,
  }));

const buildExternalLinks = (
  title: string,
  year: string | null,
  isDocumentary: boolean
): ExternalWatchLink[] => {
  const base = [title, year].filter(Boolean).join(' ');
  const ytQuery = encodeURIComponent(
    isDocumentary ? `${base} documentario` : `${base} film completo`
  );
  const ytTrailer = encodeURIComponent(`${base} trailer`);
  const archiveQuery = encodeURIComponent(`${title}${year ? ` ${year}` : ''}`);
  return [
    {
      id: 'youtube-search',
      label: 'Cerca su YouTube',
      url: `https://www.youtube.com/results?search_query=${ytQuery}`,
      hint: isDocumentary
        ? 'Documentari e film spesso disponibili legalmente su YouTube'
        : 'Cerca il titolo su YouTube (trailer, clip o versioni libere)',
    },
    {
      id: 'youtube-trailer',
      label: 'Trailer su YouTube',
      url: `https://www.youtube.com/results?search_query=${ytTrailer}`,
      hint: 'Trailer e anteprime',
    },
    {
      id: 'archive',
      label: 'Internet Archive',
      url: `https://archive.org/search?query=${archiveQuery}&and[]=mediatype%3A%22movies%22`,
      hint: 'Videoteca pubblica: film e documentari di pubblico dominio o con licenza libera',
    },
  ];
};

const tmdbFetch = async (path: string, apiKey: string, params: Record<string, string> = {}) => {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('language', 'it-IT');
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  const upstream = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!upstream.ok) {
    throw new Error(`TMDB non disponibile (HTTP ${upstream.status}).`);
  }
  return upstream.json();
};

const getCreditsDirectors = async (mediaType: 'movie' | 'tv', id: number, apiKey: string) => {
  try {
    const credits = await tmdbFetch(`/${mediaType}/${id}/credits`, apiKey);
    const crew = Array.isArray(credits.crew) ? credits.crew : [];
    return crew
      .filter((person: any) => person.job === 'Director')
      .slice(0, 3)
      .map((person: any) => String(person.name));
  } catch {
    return [] as string[];
  }
};

const getWatchProvidersByRegion = async (
  mediaType: 'movie' | 'tv',
  id: number,
  apiKey: string
): Promise<RegionProviders[]> => {
  try {
    const data = await tmdbFetch(`/${mediaType}/${id}/watch/providers`, apiKey);
    const results = data?.results || {};
    return WATCH_REGIONS.map((region) => {
      const entry = results[region.code] || {};
      return {
        country: region.code,
        label: region.label,
        flatrate: mapProviders(entry.flatrate),
        rent: mapProviders(entry.rent),
        buy: mapProviders(entry.buy),
        link: typeof entry.link === 'string' ? entry.link : null,
      };
    }).filter(
      (region) =>
        region.flatrate.length + region.rent.length + region.buy.length > 0 || region.country === 'IT'
    );
  } catch {
    return emptyRegionProviders();
  }
};

const getYoutubeVideos = async (
  mediaType: 'movie' | 'tv',
  id: number,
  apiKey: string
): Promise<YoutubeVideo[]> => {
  try {
    const data = await tmdbFetch(`/${mediaType}/${id}/videos`, apiKey);
    const list = Array.isArray(data.results) ? data.results : [];
    const youtube = list.filter(
      (clip: any) =>
        clip.site === 'YouTube'
        && typeof clip.key === 'string'
        && ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Documentary'].includes(String(clip.type))
    );
    // Prefer Italian / official trailers, then others
    youtube.sort((a: any, b: any) => {
      const score = (clip: any) =>
        (clip.official ? 4 : 0)
        + (String(clip.type) === 'Trailer' ? 2 : 0)
        + (String(clip.iso_639_1) === 'it' ? 1 : 0);
      return score(b) - score(a);
    });
    return youtube.slice(0, 4).map((clip: any) => ({
      id: String(clip.key),
      name: String(clip.name || clip.type || 'Video'),
      type: String(clip.type || 'Video'),
      official: Boolean(clip.official),
      url: `https://www.youtube.com/watch?v=${clip.key}`,
    }));
  } catch {
    return [];
  }
};

const enrichResult = async (item: any, apiKey: string, genreMap: Map<number, string>) => {
  const mediaType: 'movie' | 'tv' = item.media_type === 'tv' || item.first_air_date ? 'tv' : 'movie';
  const id = Number(item.id);
  const title = mediaType === 'tv' ? item.name || item.original_name : item.title || item.original_title;
  const yearSource = mediaType === 'tv' ? item.first_air_date : item.release_date;
  const genreIds: number[] = Array.isArray(item.genre_ids) ? item.genre_ids : [];
  const genres = genreIds.map((gid) => genreMap.get(gid)).filter(Boolean) as string[];
  const year = yearSource ? String(yearSource).slice(0, 4) : null;
  const isDocumentary = genreIds.includes(DOC_GENRE_ID)
    || genres.some((g) => g.toLowerCase().includes('document'));

  const [directors, providersByRegion, youtube] = await Promise.all([
    getCreditsDirectors(mediaType, id, apiKey),
    getWatchProvidersByRegion(mediaType, id, apiKey),
    getYoutubeVideos(mediaType, id, apiKey),
  ]);

  const italy = providersByRegion.find((region) => region.country === 'IT') || {
    flatrate: [],
    rent: [],
    buy: [],
    link: null,
  };

  return {
    id: `${mediaType}-${id}`,
    tmdbId: id,
    mediaType,
    title: String(title || 'Senza titolo'),
    originalTitle: String(item.original_title || item.original_name || title || ''),
    overview: String(item.overview || 'Nessuna trama disponibile in italiano.'),
    year,
    posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
    genres,
    directors,
    rating: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : null,
    providers: {
      flatrate: italy.flatrate,
      rent: italy.rent,
      buy: italy.buy,
      link: italy.link,
    },
    providersByRegion,
    youtube,
    externalLinks: buildExternalLinks(String(title || ''), year, isDocumentary),
    sample: false,
  };
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return sendJson(response, 405, { error: 'Metodo non consentito.' });
  }

  const requestUrl = new URL(request.url || '/', 'http://localhost');
  const search = (requestUrl.searchParams.get('search') || '').trim();
  const kind = (requestUrl.searchParams.get('kind') || 'all').toLowerCase();
  const apiKey = process.env.TMDB_API_KEY || '';

  if (search.length > 0 && search.length < 2) {
    return sendJson(response, 400, { error: 'Scrivi almeno 2 caratteri per cercare.' });
  }

  // Demo fallback when the TMDB secret is not bound yet
  if (!apiKey) {
    const q = search.toLowerCase();
    let results = SAMPLE_TITLES;
    if (q) {
      results = SAMPLE_TITLES.filter(
        (item) =>
          item.title.toLowerCase().includes(q)
          || item.originalTitle.toLowerCase().includes(q)
          || item.overview.toLowerCase().includes(q)
          || item.directors.some((d) => d.toLowerCase().includes(q))
      );
    }
    if (kind === 'documentary') {
      results = results.filter((item) =>
        item.genres.some((g) => g.toLowerCase().includes('document') || g.toLowerCase().includes('storia'))
      );
      if (results.length === 0) results = SAMPLE_TITLES.slice(0, 2);
    }
    const enrichedSamples = results.map((item) => {
      const isDocumentary = item.genres.some(
        (g) => g.toLowerCase().includes('document') || g.toLowerCase().includes('storia')
      );
      return {
        ...item,
        providersByRegion: [
          {
            country: 'IT',
            label: 'Italia',
            flatrate: item.providers.flatrate,
            rent: item.providers.rent,
            buy: item.providers.buy,
            link: null,
          },
          {
            country: 'US',
            label: 'USA',
            flatrate: item.providers.flatrate.slice(0, 1),
            rent: item.providers.rent,
            buy: item.providers.buy,
            link: null,
          },
        ],
        youtube: [],
        externalLinks: buildExternalLinks(item.title, item.year, isDocumentary),
      };
    });
    return sendJson(response, 200, {
      results: enrichedSamples,
      source: 'sample',
      attribution: 'Dati di esempio. Collega il segreto TMDB_API_KEY per la ricerca reale (TMDB).',
    });
  }

  try {
    const [movieGenres, tvGenres] = await Promise.all([
      tmdbFetch('/genre/movie/list', apiKey),
      tmdbFetch('/genre/tv/list', apiKey),
    ]);
    const genreMap = new Map<number, string>();
    for (const g of [...(movieGenres.genres || []), ...(tvGenres.genres || [])]) {
      genreMap.set(Number(g.id), String(g.name));
    }

    let rawResults: any[] = [];
    if (kind === 'documentary') {
      const data = await tmdbFetch('/discover/movie', apiKey, {
        with_genres: String(DOC_GENRE_ID),
        sort_by: 'popularity.desc',
        ...(search ? { with_text_query: search } : {}),
      });
      // discover doesn't support with_text_query on all plans — also run search and intersect genre
      if (search) {
        const searched = await tmdbFetch('/search/movie', apiKey, { query: search, include_adult: 'false' });
        rawResults = (searched.results || [])
          .filter((item: any) => Array.isArray(item.genre_ids) && item.genre_ids.includes(DOC_GENRE_ID))
          .map((item: any) => ({ ...item, media_type: 'movie' }));
        if (rawResults.length === 0) {
          rawResults = (data.results || []).slice(0, 12).map((item: any) => ({ ...item, media_type: 'movie' }));
        }
      } else {
        rawResults = (data.results || []).slice(0, 12).map((item: any) => ({ ...item, media_type: 'movie' }));
      }
    } else if (search) {
      const data = await tmdbFetch('/search/multi', apiKey, { query: search, include_adult: 'false' });
      rawResults = (data.results || []).filter(
        (item: any) => item.media_type === 'movie' || item.media_type === 'tv'
      );
    } else {
      const data = await tmdbFetch('/trending/movie/week', apiKey);
      rawResults = (data.results || []).slice(0, 12).map((item: any) => ({ ...item, media_type: 'movie' }));
    }

    const limited = rawResults.slice(0, 10);
    const results = [];
    for (const item of limited) {
      results.push(await enrichResult(item, apiKey, genreMap));
    }

    response.setHeader('Cache-Control', 'public, max-age=120');
    return sendJson(response, 200, {
      results,
      source: 'tmdb',
      attribution: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Errore durante la ricerca cinema.';
    return sendJson(response, 502, { error: message });
  }
}
