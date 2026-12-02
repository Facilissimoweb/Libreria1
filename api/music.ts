import type { IncomingMessage, ServerResponse } from 'node:http';

const MB_BASE = 'https://musicbrainz.org/ws/2';
const COVER_ART = 'https://coverartarchive.org/release-group';
const DEEZER_SEARCH = 'https://api.deezer.com/search/album';
const USER_AGENT = 'Ru-Libreria/1.0 (https://github.com/Facilissimoweb/Libreria1; music search)';

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

type MusicLink = { id: string; label: string; url: string };

type MusicTitle = {
  id: string;
  mbid?: string;
  kind: 'album' | 'artist' | 'recording';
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
};

const SAMPLE: MusicTitle[] = [
  {
    id: 'sample-abbey',
    kind: 'album',
    title: 'Abbey Road',
    artist: 'The Beatles',
    year: '1969',
    type: 'Album',
    coverUrl: null,
    previewUrl: null,
    externalUrl: 'https://musicbrainz.org/release-group/90d9279f-c1c5-3e3c-8a85-0e0f96ad9e22',
    links: [
      {
        id: 'yt',
        label: 'Cerca su YouTube',
        url: 'https://www.youtube.com/results?search_query=The%20Beatles%20Abbey%20Road',
      },
    ],
    source: 'sample',
    sample: true,
  },
  {
    id: 'sample-kind',
    kind: 'album',
    title: 'Kind of Blue',
    artist: 'Miles Davis',
    year: '1959',
    type: 'Album',
    coverUrl: null,
    previewUrl: null,
    externalUrl: 'https://musicbrainz.org/release-group/1b8ac910-b33a-3d4c-8e3e-0b1e5c3d3b0e',
    links: [
      {
        id: 'yt',
        label: 'Cerca su YouTube',
        url: 'https://www.youtube.com/results?search_query=Miles%20Davis%20Kind%20of%20Blue',
      },
    ],
    source: 'sample',
    sample: true,
  },
];

const fetchJson = async (url: string) => {
  const upstream = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
  });
  if (!upstream.ok) {
    throw new Error(`HTTP ${upstream.status}`);
  }
  return upstream.json();
};

const buildLinks = (title: string, artist: string): MusicLink[] => {
  const q = encodeURIComponent(`${artist} ${title}`.trim());
  return [
    {
      id: 'youtube',
      label: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${q}`,
    },
    {
      id: 'spotify',
      label: 'Spotify',
      url: `https://open.spotify.com/search/${q}`,
    },
    {
      id: 'archive',
      label: 'Internet Archive',
      url: `https://archive.org/search?query=${q}&and[]=mediatype%3A%22audio%22`,
    },
  ];
};

const coverForReleaseGroup = async (mbid: string): Promise<string | null> => {
  try {
    const data = await fetchJson(`${COVER_ART}/${mbid}`);
    const images = Array.isArray(data.images) ? data.images : [];
    const front = images.find((img: any) => img.front) || images[0];
    return front?.thumbnails?.small || front?.thumbnails?.large || front?.image || null;
  } catch {
    return null;
  }
};

const enrichFromDeezer = async (title: string, artist: string) => {
  try {
    const url = new URL(DEEZER_SEARCH);
    url.searchParams.set('q', `${artist} ${title}`.trim());
    url.searchParams.set('limit', '1');
    const data = await fetchJson(url.toString());
    const hit = Array.isArray(data.data) ? data.data[0] : null;
    if (!hit) return { coverUrl: null as string | null, previewUrl: null as string | null };
    return {
      coverUrl: (hit.cover_medium || hit.cover || null) as string | null,
      previewUrl: (hit.preview || null) as string | null,
    };
  } catch {
    return { coverUrl: null as string | null, previewUrl: null as string | null };
  }
};

const searchAlbums = async (query: string): Promise<MusicTitle[]> => {
  const url = new URL(`${MB_BASE}/release-group/`);
  // Prefer matching artist or release title explicitly when the user types a short query.
  const lucene = /\b(AND|OR|NOT|artist:|release:|releasegroup:)\b/i.test(query)
    ? query
    : `(artist:"${query}" OR releasegroup:"${query}" OR release:"${query}" OR ${query})`;
  url.searchParams.set('query', lucene);
  url.searchParams.set('fmt', 'json');
  url.searchParams.set('limit', '10');
  const data = await fetchJson(url.toString());
  const groups = Array.isArray(data['release-groups']) ? data['release-groups'] : [];

  const mapped = groups.slice(0, 8).map(async (group: any) => {
    const mbid = String(group.id || '');
    const title = String(group.title || 'Senza titolo');
    const artist = String(
      group['artist-credit']?.[0]?.name
      || group['artist-credit']?.[0]?.artist?.name
      || 'Artista sconosciuto'
    );
    const year = group['first-release-date']
      ? String(group['first-release-date']).slice(0, 4)
      : null;
    const type = group['primary-type'] ? String(group['primary-type']) : null;

    const [mbCover, deezer] = await Promise.all([
      mbid ? coverForReleaseGroup(mbid) : Promise.resolve(null),
      enrichFromDeezer(title, artist),
    ]);

    return {
      id: `mb-rg-${mbid || title}`,
      mbid: mbid || undefined,
      kind: 'album' as const,
      title,
      artist,
      year,
      type,
      coverUrl: mbCover || deezer.coverUrl,
      previewUrl: deezer.previewUrl,
      externalUrl: mbid
        ? `https://musicbrainz.org/release-group/${mbid}`
        : `https://musicbrainz.org/search?query=${encodeURIComponent(title)}&type=release_group`,
      links: buildLinks(title, artist),
      source: 'musicbrainz' as const,
    };
  });

  return Promise.all(mapped);
};

const searchArtists = async (query: string): Promise<MusicTitle[]> => {
  const url = new URL(`${MB_BASE}/artist/`);
  url.searchParams.set('query', query);
  url.searchParams.set('fmt', 'json');
  url.searchParams.set('limit', '8');
  const data = await fetchJson(url.toString());
  const artists = Array.isArray(data.artists) ? data.artists : [];
  return artists.map((artist: any) => {
    const name = String(artist.name || 'Artista sconosciuto');
    const mbid = String(artist.id || '');
    const type = artist.type ? String(artist.type) : null;
    const area = artist.area?.name ? String(artist.area.name) : null;
    return {
      id: `mb-ar-${mbid || name}`,
      mbid: mbid || undefined,
      kind: 'artist' as const,
      title: name,
      artist: area || type || 'Artista',
      year: artist['life-span']?.begin ? String(artist['life-span'].begin).slice(0, 4) : null,
      type,
      coverUrl: null,
      previewUrl: null,
      externalUrl: mbid
        ? `https://musicbrainz.org/artist/${mbid}`
        : `https://musicbrainz.org/search?query=${encodeURIComponent(name)}&type=artist`,
      links: buildLinks(name, ''),
      source: 'musicbrainz' as const,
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
  const kind = (requestUrl.searchParams.get('kind') || 'album').toLowerCase();

  if (search.length > 0 && search.length < 2) {
    return sendJson(response, 400, { error: 'Scrivi almeno 2 caratteri per cercare.' });
  }

  if (!search) {
    return sendJson(response, 200, {
      results: SAMPLE,
      source: 'sample',
      attribution: 'Esempi. Digita un artista o un album: i dati arrivano da MusicBrainz (copertine Cover Art Archive / Deezer).',
    });
  }

  try {
    const results =
      kind === 'artist'
        ? await searchArtists(search)
        : await searchAlbums(search);

    if (results.length === 0) {
      return sendJson(response, 200, {
        results: [],
        source: 'musicbrainz',
        attribution: 'Nessun risultato su MusicBrainz per questa ricerca.',
      });
    }

    response.setHeader('Cache-Control', 'public, max-age=120');
    return sendJson(response, 200, {
      results,
      source: 'musicbrainz',
      attribution:
        'Dati MusicBrainz; copertine Cover Art Archive / Deezer. Non affiliati a Spotify o YouTube.',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Errore durante la ricerca musicale.';
    const q = search.toLowerCase();
    const filtered = SAMPLE.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.artist.toLowerCase().includes(q)
    );
    return sendJson(response, 200, {
      results: filtered.length > 0 ? filtered : SAMPLE,
      source: 'sample',
      attribution: `Fallback di esempio (${message}).`,
      error: message,
    });
  }
}
