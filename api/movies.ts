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
    id: 'movie-490132',
    mediaType: 'movie' as const,
    title: 'Green Book',
    originalTitle: 'Green Book',
    overview:
      'Un buttafuori italoamericano accompagna un pianista afroamericano in un tour nel Sud degli Stati Uniti degli anni Sessanta.',
    year: '2018',
    posterUrl: 'https://image.tmdb.org/t/p/w500/7BsvSuDQuoqhWmU2fL7W9GOc596.jpg',
    genres: ['Dramma', 'Commedia'],
    directors: ['Peter Farrelly'],
    rating: 8.2,
    providers: {
      flatrate: [{ id: 119, name: 'Amazon Prime Video', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-334533',
    mediaType: 'movie' as const,
    title: 'Il diritto di contare',
    originalTitle: 'Hidden Figures',
    overview:
      'Tre matematiche afroamericane alla NASA contribuiscono in modo decisivo alle missioni spaziali americane degli anni Sessanta.',
    year: '2016',
    posterUrl: null,
    genres: ['Dramma', 'Storia'],
    directors: ['Theodore Melfi'],
    rating: 8.0,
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
    posterUrl: null,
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
    id: 'movie-370172',
    mediaType: 'movie' as const,
    title: 'Noi siamo infinito',
    originalTitle: 'The Perks of Being a Wallflower',
    overview:
      'Charlie, adolescente introverso, trova amici e un senso di appartenenza al liceo, tra musica, lettere e ferite del passato.',
    year: '2012',
    posterUrl: null,
    genres: ['Dramma', 'Romance'],
    directors: ['Stephen Chbosky'],
    rating: 7.9,
    providers: {
      flatrate: [],
      rent: [{ id: 2, name: 'Apple TV', logoUrl: null }],
      buy: [],
    },
    sample: true,
  },
  {
    id: 'movie-205596',
    mediaType: 'movie' as const,
    title: 'The Imitation Game',
    originalTitle: 'The Imitation Game',
    overview:
      'Alan Turing e il team di Bletchley Park cercano di decifrare Enigma durante la Seconda guerra mondiale.',
    year: '2014',
    posterUrl: null,
    genres: ['Dramma', 'Thriller', 'Guerra'],
    directors: ['Morten Tyldum'],
    rating: 8.0,
    providers: {
      flatrate: [{ id: 119, name: 'Amazon Prime Video', logoUrl: null }],
      rent: [],
      buy: [],
    },
    sample: true,
  },
];

type Provider = { id: number; name: string; logoUrl: string | null };

const mapProviders = (group: any[] | undefined): Provider[] => {
  if (!Array.isArray(group)) return [];
  return group.slice(0, 8).map((item) => ({
    id: Number(item.provider_id) || 0,
    name: String(item.provider_name || 'Piattaforma'),
    logoUrl: item.logo_path ? `${TMDB_IMG}${item.logo_path}` : null,
  }));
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

const getWatchProviders = async (mediaType: 'movie' | 'tv', id: number, apiKey: string) => {
  try {
    const data = await tmdbFetch(`/${mediaType}/${id}/watch/providers`, apiKey);
    const it = data?.results?.IT || {};
    return {
      flatrate: mapProviders(it.flatrate),
      rent: mapProviders(it.rent),
      buy: mapProviders(it.buy),
      link: typeof it.link === 'string' ? it.link : null,
    };
  } catch {
    return { flatrate: [], rent: [], buy: [], link: null };
  }
};

const enrichResult = async (item: any, apiKey: string, genreMap: Map<number, string>) => {
  const mediaType: 'movie' | 'tv' = item.media_type === 'tv' || item.first_air_date ? 'tv' : 'movie';
  const id = Number(item.id);
  const title = mediaType === 'tv' ? item.name || item.original_name : item.title || item.original_title;
  const yearSource = mediaType === 'tv' ? item.first_air_date : item.release_date;
  const genreIds: number[] = Array.isArray(item.genre_ids) ? item.genre_ids : [];
  const [directors, providers] = await Promise.all([
    getCreditsDirectors(mediaType, id, apiKey),
    getWatchProviders(mediaType, id, apiKey),
  ]);

  return {
    id: `${mediaType}-${id}`,
    tmdbId: id,
    mediaType,
    title: String(title || 'Senza titolo'),
    originalTitle: String(item.original_title || item.original_name || title || ''),
    overview: String(item.overview || 'Nessuna trama disponibile in italiano.'),
    year: yearSource ? String(yearSource).slice(0, 4) : null,
    posterUrl: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
    genres: genreIds.map((gid) => genreMap.get(gid)).filter(Boolean) as string[],
    directors,
    rating: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : null,
    providers,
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
    return sendJson(response, 200, {
      results,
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
