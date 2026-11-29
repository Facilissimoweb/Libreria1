export type AppPage = 'home' | 'search' | 'library' | 'diary' | 'profile' | 'reader';

const PAGE_PATHS: Record<AppPage, string> = {
  home: '/',
  search: '/ricerca',
  library: '/libreria',
  diary: '/note',
  profile: '/profilo',
  reader: '/lettore',
};

const PATH_TO_PAGE = Object.fromEntries(
  Object.entries(PAGE_PATHS).map(([page, path]) => [path, page])
) as Record<string, AppPage>;

export function pathToPage(pathname: string): AppPage {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_PAGE[clean] || 'home';
}

export function pageToPath(page: AppPage): string {
  return PAGE_PATHS[page] || '/';
}

export function readPageFromLocation(): AppPage {
  if (typeof window === 'undefined') return 'home';
  return pathToPage(window.location.pathname);
}
