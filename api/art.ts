import type { IncomingMessage, ServerResponse } from 'node:http';

const MET_OBJECTS = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';
const MET_SEARCH_V11 = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
const MET_SEARCH_V1 = 'https://collectionapi.metmuseum.org/public/collection/v1/search';
const AIC_BASE = 'https://api.artic.edu/api/v1';
const EUROPEANA_SEARCH = 'https://api.europeana.eu/record/v2/search.json';
const USER_AGENT = 'Ru-Libreria/1.0 art catalog search';

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

type ArtWork = {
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
};

const SAMPLE_WORKS: ArtWork[] = [
  {
    id: 'sample-met-436535',
    title: 'Wheat Field with Cypresses',
    artist: 'Vincent van Gogh',
    date: '1889',
    medium: 'Oil on canvas',
    museum: 'The Metropolitan Museum of Art',
    place: 'Francia',
    imageUrl: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP-42549-001.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/436535',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-aic-27992',
    title: 'A Sunday on La Grande Jatte — 1884',
    artist: 'Georges Seurat',
    date: '1884–1886',
    medium: 'Oil on canvas',
    museum: 'Art Institute of Chicago',
    place: 'Francia',
    imageUrl: 'https://www.artic.edu/iiif/2/2d484387-2509-5e8e-2c43-22f9981972eb/full/400,/0/default.jpg',
    externalUrl: 'https://www.artic.edu/artworks/27992',
    license: 'Public Domain (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-met-438821',
    title: 'Ia Orana Maria (Hail Mary)',
    artist: 'Paul Gauguin',
    date: '1891',
    medium: 'Oil on canvas',
    museum: 'The Metropolitan Museum of Art',
    place: 'Tahiti',
    imageUrl: 'https://images.metmuseum.org/CRDImages/ep/web-large/DT1025.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/438821',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-aic-28560',
    title: 'The Bedroom',
    artist: 'Vincent van Gogh',
    date: '1889',
    medium: 'Oil on canvas',
    museum: 'Art Institute of Chicago',
    place: 'Francia',
    imageUrl: 'https://www.artic.edu/iiif/2/6644829f-f292-c5c4-a73c-0356a6fdbf0d/full/400,/0/default.jpg',
    externalUrl: 'https://www.artic.edu/artworks/28560',
    license: 'Public Domain (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-met-438817',
    title: 'The Dance Class',
    artist: 'Edgar Degas',
    date: '1874',
    medium: 'Oil on canvas',
    museum: 'The Metropolitan Museum of Art',
    place: 'Francia',
    imageUrl: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP-20101-001.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/438817',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-aic-6565',
    title: 'American Gothic',
    artist: 'Grant Wood',
    date: '1930',
    medium: 'Oil on beaverboard',
    museum: 'Art Institute of Chicago',
    place: 'Stati Uniti',
    imageUrl: 'https://www.artic.edu/iiif/2/b272df73-a965-ac37-4172-be4e99483637/full/400,/0/default.jpg',
    externalUrl: 'https://www.artic.edu/artworks/6565',
    license: '© Estate / verifica sul sito (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-met-45434',
    title: 'Under the Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    date: 'ca. 1830–32',
    medium: 'Woodblock print',
    museum: 'The Metropolitan Museum of Art',
    place: 'Giappone',
    imageUrl: 'https://images.metmuseum.org/CRDImages/as/web-large/DP130155.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/45434',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-aic-111628',
    title: 'Nighthawks',
    artist: 'Edward Hopper',
    date: '1942',
    medium: 'Oil on canvas',
    museum: 'Art Institute of Chicago',
    place: 'Stati Uniti',
    imageUrl: 'https://www.artic.edu/iiif/2/831a05de-d3f6-f4fa-a460-23008dd58dda/full/400,/0/default.jpg',
    externalUrl: 'https://www.artic.edu/artworks/111628',
    license: '© Estate / verifica sul sito (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-met-436105',
    title: 'The Death of Socrates',
    artist: 'Jacques Louis David',
    date: '1787',
    medium: 'Oil on canvas',
    museum: 'The Metropolitan Museum of Art',
    place: 'Francia',
    imageUrl: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP-13139-001.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/436105',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
  {
    id: 'sample-met-436528',
    title: 'Irises',
    artist: 'Vincent van Gogh',
    date: '1890',
    medium: 'Oil on canvas',
    museum: 'The Metropolitan Museum of Art',
    place: 'Francia',
    imageUrl: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP346474.jpg',
    externalUrl: 'https://www.metmuseum.org/art/collection/search/436528',
    license: 'Open Access (esempio)',
    source: 'sample',
  },
];

const fetchJson = async (url: string, init?: RequestInit) => {
  const upstream = await fetch(url, {
    ...init,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!upstream.ok) {
    throw new Error(`HTTP ${upstream.status} su ${url}`);
  }
  return upstream.json();
};

const searchMet = async (query: string): Promise<ArtWork[]> => {
  const q = query || 'painting';
  let ids: number[] = [];
  try {
    const searchUrl = new URL(MET_SEARCH_V11);
    searchUrl.searchParams.set('q', q);
    searchUrl.searchParams.set('hasImages', 'true');
    searchUrl.searchParams.set('limit', '8');
    const search = await fetchJson(searchUrl.toString());
    ids = Array.isArray(search.objectIDs) ? search.objectIDs.slice(0, 8) : [];
  } catch {
    const fallbackUrl = new URL(MET_SEARCH_V1);
    fallbackUrl.searchParams.set('q', q);
    fallbackUrl.searchParams.set('hasImages', 'true');
    const search = await fetchJson(fallbackUrl.toString());
    ids = Array.isArray(search.objectIDs) ? search.objectIDs.slice(0, 8) : [];
  }

  const works: ArtWork[] = [];
  for (const id of ids) {
    try {
      const object = await fetchJson(`${MET_OBJECTS}/${id}`);
      works.push({
        id: `met-${id}`,
        title: String(object.title || 'Senza titolo'),
        artist: String(object.artistDisplayName || object.culture || 'Artista sconosciuto'),
        date: object.objectDate ? String(object.objectDate) : null,
        medium: object.medium ? String(object.medium) : null,
        museum: 'The Metropolitan Museum of Art',
        place: object.country || object.culture || null,
        imageUrl: object.primaryImageSmall || object.primaryImage || null,
        externalUrl: object.objectURL || `https://www.metmuseum.org/art/collection/search/${id}`,
        license: object.isPublicDomain ? 'Public Domain / Open Access' : 'Diritti del museo / verifica sul sito',
        source: 'met',
      });
    } catch {
      // skip single object failures
    }
  }
  return works;
};

const searchAic = async (query: string): Promise<ArtWork[]> => {
  const url = new URL(`${AIC_BASE}/artworks/search`);
  url.searchParams.set('q', query || 'painting');
  url.searchParams.set('limit', '8');
  url.searchParams.set(
    'fields',
    'id,title,artist_display,date_display,image_id,medium_display,place_of_origin,is_public_domain'
  );
  const data = await fetchJson(url.toString());
  const items = Array.isArray(data.data) ? data.data : [];
  const iiif = data.config?.iiif_url || 'https://www.artic.edu/iiif/2';
  return items.map((item: any) => ({
    id: `aic-${item.id}`,
    title: String(item.title || 'Senza titolo'),
    artist: String(item.artist_display || 'Artista sconosciuto').split('\n')[0],
    date: item.date_display ? String(item.date_display) : null,
    medium: item.medium_display ? String(item.medium_display) : null,
    museum: 'Art Institute of Chicago',
    place: item.place_of_origin ? String(item.place_of_origin) : null,
    imageUrl: item.image_id ? `${iiif}/${item.image_id}/full/400,/0/default.jpg` : null,
    externalUrl: `https://www.artic.edu/artworks/${item.id}`,
    license: item.is_public_domain ? 'Public Domain' : 'Diritti del museo / verifica sul sito',
    source: 'aic' as const,
  }));
};

const searchEuropeana = async (query: string, apiKey: string): Promise<ArtWork[]> => {
  const url = new URL(EUROPEANA_SEARCH);
  url.searchParams.set('query', query || 'art');
  url.searchParams.set('theme', 'art');
  url.searchParams.set('media', 'true');
  url.searchParams.set('thumbnail', 'true');
  url.searchParams.set('rows', '8');
  url.searchParams.set('profile', 'standard');
  const data = await fetchJson(url.toString(), {
    headers: { 'X-Api-Key': apiKey },
  });
  const items = Array.isArray(data.items) ? data.items : [];
  return items.map((item: any, index: number) => {
    const title = Array.isArray(item.title) ? item.title[0] : item.title;
    const creator = Array.isArray(item.dcCreator) ? item.dcCreator[0] : item.dcCreator;
    const preview = Array.isArray(item.edmPreview) ? item.edmPreview[0] : item.edmPreview;
    const link = Array.isArray(item.guid) ? item.guid[0] : item.guid || item.link;
    const place = Array.isArray(item.country) ? item.country[0] : item.country;
    const rights = Array.isArray(item.rights) ? item.rights[0] : item.rights;
    return {
      id: `eu-${item.id || index}`,
      title: String(title || 'Senza titolo'),
      artist: String(creator || 'Artista sconosciuto'),
      date: null,
      medium: null,
      museum: String(item.dataProvider?.[0] || item.provider?.[0] || 'Europeana'),
      place: place ? String(place) : null,
      imageUrl: preview ? String(preview) : null,
      externalUrl: String(link || 'https://www.europeana.eu'),
      license: rights ? String(rights) : 'Vedi scheda Europeana',
      source: 'europeana' as const,
    };
  });
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return sendJson(response, 405, { error: 'Metodo non consentito.' });
  }

  const requestUrl = new URL(request.url || '/', 'http://localhost');
  const search = (requestUrl.searchParams.get('search') || '').trim();
  const europeanaKey = process.env.EUROPEANA_API_KEY || '';

  if (search.length > 0 && search.length < 2) {
    return sendJson(response, 400, { error: 'Scrivi almeno 2 caratteri per cercare.' });
  }

  // Offline / blocked-network fallback uses samples only when every source fails
  try {
    const tasks: Promise<ArtWork[]>[] = [
      searchMet(search || 'painting'),
      searchAic(search || 'painting'),
    ];
    if (europeanaKey) {
      tasks.push(searchEuropeana(search || 'art', europeanaKey));
    }

    const settled = await Promise.allSettled(tasks);
    const results: ArtWork[] = [];
    const sourcesUsed: string[] = [];
    settled.forEach((result, index) => {
      const label = index === 0 ? 'Met' : index === 1 ? 'AIC' : 'Europeana';
      if (result.status === 'fulfilled' && result.value.length > 0) {
        results.push(...result.value);
        sourcesUsed.push(label);
      }
    });

    if (results.length === 0) {
      const q = search.toLowerCase();
      const filtered = q
        ? SAMPLE_WORKS.filter(
            (work) =>
              work.title.toLowerCase().includes(q)
              || work.artist.toLowerCase().includes(q)
              || (work.museum || '').toLowerCase().includes(q)
          )
        : SAMPLE_WORKS;
      return sendJson(response, 200, {
        results: filtered.length > 0 ? filtered : SAMPLE_WORKS,
        source: 'sample',
        attribution:
          'Dati di esempio. Met e Art Institute of Chicago non richiedono chiave; opzionale EUROPEANA_API_KEY per i musei europei.',
      });
    }

    response.setHeader('Cache-Control', 'public, max-age=120');
    return sendJson(response, 200, {
      results: results.slice(0, 18),
      source: 'live',
      attribution: `Fonti: ${sourcesUsed.join(', ')}.${
        europeanaKey ? '' : ' Aggiungi EUROPEANA_API_KEY per includere Europeana (musei europei).'
      }`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Errore durante la ricerca arte.';
    return sendJson(response, 502, { error: message });
  }
}
