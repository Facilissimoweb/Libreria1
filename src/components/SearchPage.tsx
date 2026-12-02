import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, Compass, Heart, Sparkles, Filter, Leaf, Coffee, HelpCircle, X, CheckSquare,
  Globe, Plus, Loader2, ExternalLink, ShoppingBag, ArrowRight, Clapperboard, Film, Palette, Music2,
} from 'lucide-react';
import { Book } from '../types';
import { MOOD_READING_MAP } from '../data';
import { BookSearchService, ExternalBook } from '../utils/bookSearch';
import { MovieSearchService, CinemaTitle } from '../utils/movieSearch';
import { ArtSearchService, ArtWork } from '../utils/artSearch';
import { MusicSearchService, MusicTitle } from '../utils/musicSearch';
import { BookService } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AIProvider } from '../utils/aiProvider';
import { getBuyLinks } from '../utils/buyLinks';

interface SearchPageProps {
  books: Book[];
  onNavigateToLibrary?: () => void;
}

type DetailTarget =
  | { kind: 'external'; book: ExternalBook }
  | { kind: 'suggestion'; book: Book };

const VIBE_ICONS = {
  'v-silence': Leaf,
  'v-nostalgia': Heart,
  'v-wisdom': Compass,
  'v-creative': Coffee,
} as const;

export default function SearchPage({ books, onNavigateToLibrary }: SearchPageProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [contentScope, setContentScope] = useState<'books' | 'cinema' | 'art' | 'music'>('books');
  const [cinemaKind, setCinemaKind] = useState<'all' | 'documentary'>('all');
  const [cinemaResults, setCinemaResults] = useState<CinemaTitle[]>([]);
  const [cinemaAttribution, setCinemaAttribution] = useState<string | null>(null);
  const [isSearchingCinema, setIsSearchingCinema] = useState(false);
  const [cinemaError, setCinemaError] = useState<string | null>(null);
  const [selectedCinema, setSelectedCinema] = useState<CinemaTitle | null>(null);
  const [artResults, setArtResults] = useState<ArtWork[]>([]);
  const [artAttribution, setArtAttribution] = useState<string | null>(null);
  const [isSearchingArt, setIsSearchingArt] = useState(false);
  const [artError, setArtError] = useState<string | null>(null);
  const [selectedArt, setSelectedArt] = useState<ArtWork | null>(null);
  const [musicKind, setMusicKind] = useState<'album' | 'artist'>('album');
  const [musicResults, setMusicResults] = useState<MusicTitle[]>([]);
  const [musicAttribution, setMusicAttribution] = useState<string | null>(null);
  const [isSearchingMusic, setIsSearchingMusic] = useState(false);
  const [musicError, setMusicError] = useState<string | null>(null);
  const [selectedMusic, setSelectedMusic] = useState<MusicTitle | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'Tutti' | 'Classici' | 'Poesia' | 'Romanzi' | 'Filosofia'>('Tutti');
  const [detailTarget, setDetailTarget] = useState<DetailTarget | null>(null);
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [searchMode, setSearchMode] = useState<'all' | 'downloadable' | 'illustrated'>('downloadable');

  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualCategory, setManualCategory] = useState('Romanzi');
  const [manualDescription, setManualDescription] = useState('');
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [externalResults, setExternalResults] = useState<ExternalBook[]>([]);
  const [isSearchingExternal, setIsSearchingExternal] = useState(false);
  const [externalSearchError, setExternalSearchError] = useState<string | null>(null);
  const [poeticIntro, setPoeticIntro] = useState<string | null>(null);
  const [isGeneratingIntro, setIsGeneratingIntro] = useState(false);

  const [selectedVibe, setSelectedVibe] = useState<string | null>(null);
  const [moodBooks, setMoodBooks] = useState<Book[]>([]);
  const [customVibeInput, setCustomVibeInput] = useState('');

  // Same resolve metrics as Home curated texts
  const [matches, setMatches] = useState<ExternalBook[]>([]);
  const [activeMatch, setActiveMatch] = useState<ExternalBook | null>(null);
  const [commerceIsbn, setCommerceIsbn] = useState<string | undefined>(undefined);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const galleryBooks = useMemo(() => {
    return books.filter((book) => {
      const matchCategory = selectedCategory === 'Tutti' || book.category === selectedCategory;
      if (!matchCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.description.toLowerCase().includes(q)
      );
    });
  }, [books, selectedCategory, searchQuery]);

  useEffect(() => {
    if (contentScope !== 'cinema') return;
    const timer = setTimeout(async () => {
      setIsSearchingCinema(true);
      setCinemaError(null);
      try {
        const data = await MovieSearchService.search(searchQuery, cinemaKind);
        setCinemaResults(data.results);
        setCinemaAttribution(data.attribution || null);
        if (data.error) setCinemaError(data.error);
      } catch (error) {
        setCinemaResults([]);
        setCinemaError(error instanceof Error ? error.message : 'Ricerca cinema non disponibile.');
      } finally {
        setIsSearchingCinema(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [contentScope, searchQuery, cinemaKind]);

  useEffect(() => {
    if (contentScope !== 'art') return;
    const timer = setTimeout(async () => {
      setIsSearchingArt(true);
      setArtError(null);
      try {
        const data = await ArtSearchService.search(searchQuery);
        setArtResults(data.results);
        setArtAttribution(data.attribution || null);
        if (data.error) setArtError(data.error);
      } catch (error) {
        setArtResults([]);
        setArtError(error instanceof Error ? error.message : 'Ricerca arte non disponibile.');
      } finally {
        setIsSearchingArt(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [contentScope, searchQuery]);

  useEffect(() => {
    if (contentScope !== 'music') return;
    const timer = setTimeout(async () => {
      setIsSearchingMusic(true);
      setMusicError(null);
      try {
        const data = await MusicSearchService.search(searchQuery, musicKind);
        setMusicResults(data.results);
        setMusicAttribution(data.attribution || null);
        if (data.error) setMusicError(data.error);
      } catch (error) {
        setMusicResults([]);
        setMusicError(error instanceof Error ? error.message : 'Ricerca musicale non disponibile.');
      } finally {
        setIsSearchingMusic(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [contentScope, searchQuery, musicKind]);

  useEffect(() => {
    if (contentScope !== 'books') return;
    const timer = setTimeout(async () => {
      const minChars = searchMode === 'illustrated' ? 2 : 3;
      if (searchQuery.length >= minChars) {
        setIsSearchingExternal(true);
        setExternalSearchError(null);
        try {
          let results: ExternalBook[];
          if (searchMode === 'downloadable') {
            const sourceNames = ['Wikisource', 'Project Gutenberg', 'Liber Liber'] as const;
            const sources = await Promise.allSettled([
              BookSearchService.searchWikisource(searchQuery),
              BookSearchService.searchGutenberg(searchQuery),
              BookSearchService.searchLiberLiber(searchQuery),
            ]);
            const unavailableSources: string[] = [];
            const sourceResults = sources.map((source, index) => {
              if (source.status === 'fulfilled') return source.value;
              unavailableSources.push(sourceNames[index]);
              return [];
            });

            results = sourceResults.flat().filter((book) => book.downloadSource);
            setExternalSearchError(
              unavailableSources.length > 0
                ? `Ricerca parziale: ${unavailableSources.join(', ')} non ${unavailableSources.length === 1 ? 'è disponibile' : 'sono disponibili'}. Mostro comunque i risultati delle altre fonti.`
                : null
            );
          } else if (searchMode === 'illustrated') {
            results = await BookSearchService.searchIllustrated(searchQuery);
            if (results.length === 0) {
              setExternalSearchError('Nessun libro illustrato trovato con questi termini. Prova un titolo, un illustratore o un soggetto.');
            }
          } else {
            results = await BookSearchService.unifiedSearch(searchQuery);
          }

          setExternalResults(results);
        } catch (error) {
          console.error('Search error:', error);
          setExternalResults([]);
          setExternalSearchError(error instanceof Error ? error.message : 'Ricerca non disponibile al momento.');
        } finally {
          setIsSearchingExternal(false);
        }
      } else {
        setExternalResults([]);
        setExternalSearchError(null);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [contentScope, searchQuery, searchMode]);

  const isSearching = searchQuery.length >= 3;
  const displayResults = useMemo(
    () => (isSearching ? [...externalResults, ...galleryBooks] : galleryBooks),
    [isSearching, externalResults, galleryBooks]
  );

  const { data: readings = [] } = useQuery({
    queryKey: ['readings', user?.id],
    queryFn: () => (user ? BookService.getUserReadings(user.id) : Promise.resolve([])),
    enabled: !!user,
  });

  const isBookInLibrary = (title: string, author: string) =>
    readings.some(
      (r) =>
        r.book?.title.toLowerCase() === title.toLowerCase() &&
        r.book?.author.toLowerCase() === author.toLowerCase()
    );

  const closeDetail = () => {
    setDetailTarget(null);
    setPoeticIntro(null);
    setMatches([]);
    setActiveMatch(null);
    setCommerceIsbn(undefined);
    setResolveError(null);
    setIsResolving(false);
  };

  const openSuggestion = (book: Book) => {
    setPoeticIntro(null);
    setDetailTarget({ kind: 'suggestion', book });
  };

  const openExternal = (book: ExternalBook) => {
    setPoeticIntro(null);
    setMatches([]);
    setActiveMatch(book);
    setCommerceIsbn(book.isbn);
    setResolveError(null);
    setIsResolving(false);
    setDetailTarget({ kind: 'external', book });
  };

  useEffect(() => {
    if (!detailTarget || detailTarget.kind !== 'suggestion') return;

    let cancelled = false;
    const suggestion = detailTarget.book;

    const resolve = async () => {
      setIsResolving(true);
      setResolveError(null);
      setMatches([]);
      setActiveMatch(null);
      setCommerceIsbn(undefined);
      try {
        const found = await BookSearchService.resolveSuggestion(suggestion.title, suggestion.author);
        if (cancelled) return;
        setMatches(found);
        setActiveMatch(found[0] ?? null);
        const isbnFromMatch = found.find((book) => book.isbn)?.isbn;
        if (isbnFromMatch) {
          setCommerceIsbn(isbnFromMatch);
        } else {
          const meta = await BookSearchService.lookupCommerceMeta(suggestion.title, suggestion.author);
          if (!cancelled) setCommerceIsbn(meta.isbn);
        }
        if (found.length === 0) {
          setResolveError('Nessuna corrispondenza nelle fonti al momento. Puoi comunque salvare la scheda in Libreria.');
        }
      } catch (error) {
        if (cancelled) return;
        setResolveError(error instanceof Error ? error.message : 'Ricerca non disponibile al momento.');
      } finally {
        if (!cancelled) setIsResolving(false);
      }
    };

    void resolve();
    return () => {
      cancelled = true;
    };
  }, [detailTarget]);

  const importMutation = useMutation({
    mutationFn: async (externalBook: ExternalBook) => {
      if (!user) throw new Error('Devi essere autenticato per importare libri.');

      let filePath: string | undefined;
      try {
        if (externalBook.downloadSource) {
          const file = await BookSearchService.downloadFile(externalBook);
          const upload = await BookService.uploadLibraryFile(user.id, file);
          filePath = upload.filePath;
        }

        let book = await BookService.findBook(externalBook.title, externalBook.author);
        if (!book) {
          book = await BookService.addBookToCatalog({
            title: externalBook.title,
            author: externalBook.author,
            coverUrl: externalBook.coverUrl,
            category: externalBook.category || 'Romanzi',
            description: externalBook.description || 'Nessuna descrizione disponibile.',
            externalUrl: externalBook.externalUrl,
          });
        }

        await BookService.addReading(user.id, book.id, 'Da Leggere', '', {
          source_type: filePath ? 'internal' : 'external',
          file_path: filePath,
          external_url: externalBook.externalUrl,
        });

        return { importedText: !!filePath };
      } catch (error) {
        if (filePath) {
          try {
            await BookService.deleteLibraryFile(filePath);
          } catch (cleanupError) {
            console.error('Unable to remove uploaded book after failed import:', cleanupError);
          }
        }
        throw error;
      }
    },
    onSuccess: ({ importedText }) => {
      queryClient.invalidateQueries({ queryKey: ['readings'] });
      alert(
        importedText
          ? 'Testo integrale scaricato e aggiunto a Da Leggere.'
          : 'Scheda salvata in Da Leggere. Il testo completo non è disponibile da questa fonte.'
      );
      closeDetail();
    },
    onError: (error: Error) => {
      alert(`Errore durante l'importazione: ${error.message}`);
    },
  });

  const saveSuggestionCardMutation = useMutation({
    mutationFn: async (suggestion: Book) => {
      if (!user) throw new Error('Devi essere autenticato per salvare libri.');

      let book = await BookService.findBook(suggestion.title, suggestion.author);
      if (!book) {
        book = await BookService.addBookToCatalog({
          title: suggestion.title,
          author: suggestion.author,
          coverUrl: suggestion.coverUrl,
          category: suggestion.category,
          description: suggestion.description,
        });
      }

      await BookService.addReading(user.id, book.id, 'Da Leggere', '', {
        source_type: 'external',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readings'] });
      alert('Scheda aggiunta in Da Leggere. Potrai importare il testo più tardi da Ricerca.');
      closeDetail();
    },
    onError: (error: Error) => {
      alert(`Errore durante il salvataggio: ${error.message}`);
    },
  });

  const handleImportFromDetail = () => {
    if (!user) {
      alert('Accedi per salvare i libri nella tua libreria.');
      return;
    }
    if (activeMatch) {
      importMutation.mutate(activeMatch);
      return;
    }
    if (detailTarget?.kind === 'suggestion') {
      saveSuggestionCardMutation.mutate(detailTarget.book);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle || !manualAuthor || !user) return;

    setIsUploading(true);
    try {
      let filePath = '';
      let sourceType: 'internal' | 'external' = 'external';

      if (manualFile) {
        const uploadRes = await BookService.uploadLibraryFile(user.id, manualFile);
        filePath = uploadRes.filePath;
        sourceType = 'internal';
      }

      const book = await BookService.addBookToCatalog({
        title: manualTitle,
        author: manualAuthor,
        category: manualCategory as Book['category'],
        description: manualDescription || 'Caricamento manuale.',
        coverUrl: 'https://images.unsplash.com/photo-1543004218-ee14110497f8?auto=format&fit=crop&q=80&w=300',
        file_url: filePath,
      });

      await BookService.addReading(user.id, book.id, 'Da Leggere', '', {
        source_type: sourceType,
        file_path: filePath,
      });

      queryClient.invalidateQueries({ queryKey: ['readings'] });
      setIsAddingManual(false);
      setManualTitle('');
      setManualAuthor('');
      setManualDescription('');
      setManualFile(null);
      alert('Libro aggiunto in Da Leggere.');
    } catch (err: unknown) {
      alert('Errore durante il salvataggio: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsUploading(false);
    }
  };

  const handleAskRu = async (title: string, author: string) => {
    setIsGeneratingIntro(true);
    setPoeticIntro(null);
    try {
      const intro = await AIProvider.generatePoeticIntro(title, author);
      setPoeticIntro(intro);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'errore';
      setPoeticIntro(`Rù sta meditando profondamente in questo momento (${message}). Riprova più tardi.`);
    } finally {
      setIsGeneratingIntro(false);
    }
  };

  const handleSelectVibe = (vibeId: string) => {
    setSelectedVibe(vibeId);
    const mood = MOOD_READING_MAP[vibeId];
    if (!mood) {
      setMoodBooks([]);
      return;
    }
    setMoodBooks(
      mood.bookIds
        .map((id) => books.find((book) => book.id === id))
        .filter((book): book is Book => Boolean(book))
    );
  };

  const handleCustomVibeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = customVibeInput.trim().toLowerCase();
    if (!q) return;
    setSelectedVibe('custom');
    const scored = books
      .map((book) => {
        const hay = `${book.title} ${book.author} ${book.description}`.toLowerCase();
        let score = 0;
        for (const token of q.split(/\s+/).filter(Boolean)) {
          if (hay.includes(token)) score += 1;
        }
        return { book, score };
      })
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((row) => row.book);

    setMoodBooks(scored.length > 0 ? scored.slice(0, 3) : books.slice(0, 2));
  };

  const selectedSuggestion = detailTarget?.kind === 'suggestion' ? detailTarget.book : null;
  const selectedExternal = detailTarget?.kind === 'external' ? detailTarget.book : null;
  const detailTitle = selectedExternal?.title || selectedSuggestion?.title || '';
  const detailAuthor = selectedExternal?.author || selectedSuggestion?.author || '';
  const detailCover = activeMatch?.coverUrl || selectedExternal?.coverUrl || selectedSuggestion?.coverUrl || '';
  const detailDescription =
    activeMatch?.description || selectedExternal?.description || selectedSuggestion?.description || '';
  const alreadySaved =
    detailTitle && detailAuthor
      ? isBookInLibrary(detailTitle, detailAuthor) ||
        (activeMatch ? isBookInLibrary(activeMatch.title, activeMatch.author) : false)
      : false;
  const isSaving = importMutation.isPending || saveSuggestionCardMutation.isPending;
  const shownIsbn = activeMatch?.isbn || selectedExternal?.isbn || commerceIsbn;
  const buyLinks =
    detailTitle && detailAuthor
      ? getBuyLinks({
          title: activeMatch?.title || detailTitle,
          author: activeMatch?.author || detailAuthor,
          isbn: shownIsbn,
        })
      : [];
  const selectedMood = selectedVibe && selectedVibe !== 'custom' ? MOOD_READING_MAP[selectedVibe] : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-7xl mx-auto px-4 md:px-16 space-y-16"
    >
      <div className="space-y-4 text-center md:text-left pt-6 md:pt-10">
        <h1 className="font-serif text-3xl md:text-4xl text-on-surface font-semibold">Esplora la Galleria</h1>
        <p className="font-sans text-sm text-on-surface-variant/70">
          Libri (anche illustrati), cinema, arte e musica da cataloghi aperti.
        </p>
        <div className="inline-flex flex-wrap rounded-full border border-surface-container-high bg-white p-1 gap-1">
          <button
            type="button"
            onClick={() => setContentScope('books')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest cursor-pointer ${
              contentScope === 'books' ? 'bg-primary text-white' : 'text-on-surface-variant'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Libri
          </button>
          <button
            type="button"
            onClick={() => setContentScope('cinema')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest cursor-pointer ${
              contentScope === 'cinema' ? 'bg-primary text-white' : 'text-on-surface-variant'
            }`}
          >
            <Clapperboard className="w-3.5 h-3.5" /> Cinema
          </button>
          <button
            type="button"
            onClick={() => setContentScope('art')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest cursor-pointer ${
              contentScope === 'art' ? 'bg-primary text-white' : 'text-on-surface-variant'
            }`}
          >
            <Palette className="w-3.5 h-3.5" /> Arte
          </button>
          <button
            type="button"
            onClick={() => setContentScope('music')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest cursor-pointer ${
              contentScope === 'music' ? 'bg-primary text-white' : 'text-on-surface-variant'
            }`}
          >
            <Music2 className="w-3.5 h-3.5" /> Musica
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-surface-container/40 p-6 rounded-2xl border border-surface-container-high/60 space-y-6 shadow-sm">
            <div className="space-y-2">
              <label className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant">
                Ricerca Libera
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    contentScope === 'cinema'
                      ? 'Titolo, regista…'
                      : contentScope === 'art'
                        ? 'Artista, opera, museo…'
                        : contentScope === 'music'
                          ? 'Artista, album…'
                          : 'Titolo, autore...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-surface-container-high focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-sans text-xs"
                />
                <Search className="w-4 h-4 text-on-surface-variant/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {contentScope === 'cinema' ? (
              <div className="space-y-3">
                <span className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant flex items-center gap-1.5 pb-1 border-b border-surface-container-high">
                  <Film className="w-3.5 h-3.5 text-primary" /> Tipo
                </span>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setCinemaKind('all')}
                    className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${cinemaKind === 'all' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                  >
                    Film e serie
                  </button>
                  <button
                    type="button"
                    onClick={() => setCinemaKind('documentary')}
                    className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${cinemaKind === 'documentary' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                  >
                    Documentari
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-on-surface-variant">
                  Schede TMDB: locandina, trama, regia, piattaforme in Italia e all’estero, trailer YouTube e link a Internet Archive.
                </p>
              </div>
            ) : contentScope === 'art' ? (
              <div className="space-y-3">
                <span className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant flex items-center gap-1.5 pb-1 border-b border-surface-container-high">
                  <Palette className="w-3.5 h-3.5 text-primary" /> Cataloghi
                </span>
                <p className="text-[10px] leading-relaxed text-on-surface-variant">
                  Musei aperti: Metropolitan Museum (NY) e Art Institute of Chicago. Con la chiave Europeana si aggiungono migliaia di collezioni europee.
                </p>
              </div>
            ) : contentScope === 'music' ? (
              <div className="space-y-3">
                <span className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant flex items-center gap-1.5 pb-1 border-b border-surface-container-high">
                  <Music2 className="w-3.5 h-3.5 text-primary" /> Tipo
                </span>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setMusicKind('album')}
                    className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${musicKind === 'album' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                  >
                    Album
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicKind('artist')}
                    className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${musicKind === 'artist' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                  >
                    Artisti
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-on-surface-variant">
                  Catalogo MusicBrainz (senza chiave), copertine Cover Art Archive / Deezer, link a YouTube, Spotify e Internet Archive.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <span className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant flex items-center gap-1.5 pb-1 border-b border-surface-container-high">
                    <Globe className="w-3.5 h-3.5 text-primary" /> Sorgente
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setSearchMode('all')}
                      className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${searchMode === 'all' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                    >
                      Tutti i cataloghi
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode('downloadable')}
                      className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${searchMode === 'downloadable' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                    >
                      Testi gratuiti integrali
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode('illustrated')}
                      className={`px-3 py-2 rounded-lg font-sans text-[10px] font-bold uppercase transition-all cursor-pointer ${searchMode === 'illustrated' ? 'bg-primary text-white' : 'bg-surface border text-on-surface-variant'}`}
                    >
                      Libri illustrati
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-on-surface-variant">
                    {searchMode === 'illustrated'
                      ? 'Cerca picture books, libri illustrati e cataloghi con immagini (Open Library + Internet Archive).'
                      : 'Scrivi almeno 3 lettere per cercare nei cataloghi. Senza ricerca vedi la galleria: ogni testo si apre con fonti, import e dove acquistarlo.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <span className="font-sans font-semibold text-xs tracking-wider uppercase text-on-surface-variant flex items-center gap-1.5 pb-1 border-b border-surface-container-high">
                    <Filter className="w-3.5 h-3.5 text-primary" /> Categorie
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {(['Tutti', 'Classici', 'Poesia', 'Romanzi', 'Filosofia'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`w-full text-left px-3.5 py-2 rounded-lg font-sans text-xs font-semibold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                          selectedCategory === cat ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          {contentScope === 'cinema' ? (
            <>
              <div className="flex justify-between items-center px-2 gap-3 flex-wrap">
                <span className="font-sans font-semibold text-xs text-on-surface-variant/70 tracking-widest uppercase">
                  Cinema ({cinemaResults.length})
                </span>
                {cinemaAttribution && (
                  <span className="font-sans text-[10px] text-on-surface-variant/70 max-w-md text-right">
                    {cinemaAttribution}
                  </span>
                )}
              </div>

              {isSearchingCinema && (
                <div className="flex items-center gap-2 text-xs font-sans text-primary animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cerco film e documentari…
                </div>
              )}

              {cinemaError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {cinemaError}
                </p>
              )}

              {cinemaResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cinemaResults.map((title, index) => {
                    const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                    const platforms = [
                      ...title.providers.flatrate,
                      ...title.providers.rent.slice(0, 2),
                    ];
                    return (
                      <button
                        key={title.id}
                        type="button"
                        onClick={() => setSelectedCinema(title)}
                        className="home-book-card group cursor-pointer text-left border-0 p-0"
                      >
                        <div className="home-shelf-card h-full flex flex-col items-center px-5 pt-7 pb-6">
                          <div className={`home-cover-tilt ${tiltClass} mb-5`}>
                            {title.posterUrl ? (
                              <img
                                src={title.posterUrl}
                                alt={title.title}
                                loading="lazy"
                                className="home-cover w-full h-full object-cover rounded-sm book-shadow"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                  const fallback = event.currentTarget.nextElementSibling;
                                  if (fallback instanceof HTMLElement) fallback.hidden = false;
                                }}
                              />
                            ) : null}
                            <div
                              hidden={Boolean(title.posterUrl)}
                              className="w-full h-full rounded-sm bg-surface-container flex items-center justify-center book-shadow"
                            >
                              <Clapperboard className="w-8 h-8 text-on-surface-variant/40" />
                            </div>
                          </div>
                          <div className="w-full space-y-1.5 text-center">
                            <p className="font-sans text-[10px] uppercase tracking-widest text-on-surface-variant/70">
                              {title.mediaType === 'tv' ? 'Serie' : 'Film'}
                              {title.year ? ` · ${title.year}` : ''}
                            </p>
                            <h3 className="font-serif text-lg text-on-surface leading-snug group-hover:text-secondary transition-colors">
                              {title.title}
                            </h3>
                            {title.directors.length > 0 && (
                              <p className="font-sans text-sm text-on-surface-variant/70 italic">
                                di {title.directors.join(', ')}
                              </p>
                            )}
                            {platforms.length > 0 ? (
                              <p className="font-sans text-[10px] text-primary font-semibold uppercase tracking-widest pt-1">
                                {platforms.map((p) => p.name).slice(0, 3).join(' · ')}
                              </p>
                            ) : (
                              <p className="font-sans text-[10px] text-on-surface-variant/60 pt-1">
                                Piattaforme IT non elencate
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                !isSearchingCinema && (
                  <div className="bg-white rounded-2xl py-12 px-6 border border-surface-container-high/45 text-center space-y-3">
                    <Clapperboard className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
                    <p className="font-serif text-lg text-on-surface">Nessun titolo trovato</p>
                    <p className="text-sm text-on-surface-variant">Prova un altro titolo o passa a Documentari.</p>
                  </div>
                )
              )}
            </>
          ) : contentScope === 'art' ? (
            <>
              <div className="flex justify-between items-center px-2 gap-3 flex-wrap">
                <span className="font-sans font-semibold text-xs text-on-surface-variant/70 tracking-widest uppercase">
                  Arte ({artResults.length})
                </span>
                {artAttribution && (
                  <span className="font-sans text-[10px] text-on-surface-variant/70 max-w-md text-right">
                    {artAttribution}
                  </span>
                )}
              </div>

              {isSearchingArt && (
                <div className="flex items-center gap-2 text-xs font-sans text-primary animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cerco nei cataloghi museali…
                </div>
              )}

              {artError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {artError}
                </p>
              )}

              {artResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {artResults.map((work, index) => {
                    const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                    return (
                      <button
                        key={work.id}
                        type="button"
                        onClick={() => setSelectedArt(work)}
                        className="home-book-card group cursor-pointer text-left border-0 p-0"
                      >
                        <div className="home-shelf-card h-full flex flex-col items-center px-5 pt-7 pb-6">
                          <div className={`home-cover-tilt ${tiltClass} mb-5`}>
                            {work.imageUrl ? (
                              <img
                                src={work.imageUrl}
                                alt={work.title}
                                loading="lazy"
                                className="home-cover w-full h-full object-cover rounded-sm book-shadow"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                  const fallback = event.currentTarget.nextElementSibling;
                                  if (fallback instanceof HTMLElement) fallback.hidden = false;
                                }}
                              />
                            ) : null}
                            <div
                              hidden={Boolean(work.imageUrl)}
                              className="w-full h-full rounded-sm bg-surface-container flex items-center justify-center book-shadow"
                            >
                              <Palette className="w-8 h-8 text-on-surface-variant/40" />
                            </div>
                          </div>
                          <div className="w-full space-y-1.5 text-center">
                            <p className="font-sans text-[10px] uppercase tracking-widest text-on-surface-variant/70">
                              {work.museum}
                              {work.date ? ` · ${work.date}` : ''}
                            </p>
                            <h3 className="font-serif text-lg text-on-surface leading-snug group-hover:text-secondary transition-colors">
                              {work.title}
                            </h3>
                            <p className="font-sans text-sm text-on-surface-variant/70 italic">
                              {work.artist}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                !isSearchingArt && (
                  <div className="bg-white rounded-2xl py-12 px-6 border border-surface-container-high/45 text-center space-y-3">
                    <Palette className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
                    <p className="font-serif text-lg text-on-surface">Nessuna opera trovata</p>
                    <p className="text-sm text-on-surface-variant">Prova un artista, un titolo o un museo.</p>
                  </div>
                )
              )}
            </>
          ) : contentScope === 'music' ? (
            <>
              <div className="flex justify-between items-center px-2 gap-3 flex-wrap">
                <span className="font-sans font-semibold text-xs text-on-surface-variant/70 tracking-widest uppercase">
                  Musica ({musicResults.length})
                </span>
                {musicAttribution && (
                  <span className="font-sans text-[10px] text-on-surface-variant/70 max-w-md text-right">
                    {musicAttribution}
                  </span>
                )}
              </div>

              {isSearchingMusic && (
                <div className="flex items-center gap-2 text-xs font-sans text-primary animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cerco in MusicBrainz…
                </div>
              )}

              {musicError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {musicError}
                </p>
              )}

              {musicResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {musicResults.map((item, index) => {
                    const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedMusic(item)}
                        className="home-book-card group cursor-pointer text-left border-0 p-0"
                      >
                        <div className="home-shelf-card h-full flex flex-col items-center px-5 pt-7 pb-6">
                          <div className={`home-cover-tilt ${tiltClass} mb-5`}>
                            {item.coverUrl ? (
                              <img
                                src={item.coverUrl}
                                alt={item.title}
                                loading="lazy"
                                className="home-cover w-full h-full object-cover rounded-sm book-shadow"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                  const fallback = event.currentTarget.nextElementSibling;
                                  if (fallback instanceof HTMLElement) fallback.hidden = false;
                                }}
                              />
                            ) : null}
                            <div
                              hidden={Boolean(item.coverUrl)}
                              className="w-full h-full rounded-sm bg-surface-container flex items-center justify-center book-shadow"
                            >
                              <Music2 className="w-8 h-8 text-on-surface-variant/40" />
                            </div>
                          </div>
                          <div className="w-full space-y-1.5 text-center">
                            <p className="font-sans text-[10px] uppercase tracking-widest text-on-surface-variant/70">
                              {item.kind === 'artist' ? 'Artista' : item.type || 'Album'}
                              {item.year ? ` · ${item.year}` : ''}
                            </p>
                            <h3 className="font-serif text-lg text-on-surface leading-snug group-hover:text-secondary transition-colors">
                              {item.title}
                            </h3>
                            <p className="font-sans text-sm text-on-surface-variant/70 italic">
                              {item.artist}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                !isSearchingMusic && (
                  <div className="bg-white rounded-2xl py-12 px-6 border border-surface-container-high/45 text-center space-y-3">
                    <Music2 className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
                    <p className="font-serif text-lg text-on-surface">Nessun risultato musicale</p>
                    <p className="text-sm text-on-surface-variant">Prova un artista o un album, oppure passa ad Artisti.</p>
                  </div>
                )
              )}
            </>
          ) : (
            <>
          <div className="flex justify-between items-center px-2">
            <span className="font-sans font-semibold text-xs text-on-surface-variant/70 tracking-widest uppercase">
              {isSearching ? `Risultati (${displayResults.length})` : `Galleria (${displayResults.length})`}
            </span>
            <button
              type="button"
              onClick={() => setIsAddingManual(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg font-sans font-bold text-[10px] uppercase tracking-widest transition-all hover:bg-secondary/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Aggiungi Manualmente
            </button>
          </div>

          {isSearchingExternal && (
            <div className="flex items-center gap-2 text-xs font-sans text-primary mb-4 animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Consultazione cataloghi in corso...
            </div>
          )}

          {externalSearchError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {externalSearchError}
            </p>
          )}

          {displayResults.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-7">
              {displayResults.map((book, index) => {
                const external =
                  'source' in book && typeof (book as ExternalBook).source === 'string'
                    ? (book as ExternalBook)
                    : null;
                const title = book.title;
                const author = book.author;
                const statusLabel = !external ? (book as Book).status : null;
                const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                return (
                  <motion.button
                    layout
                    type="button"
                    key={`${external ? external.source : 'gallery'}-${book.id}`}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ delay: Math.min(index, 8) * 0.05, duration: 0.45 }}
                    onClick={() => {
                      if (external) {
                        openExternal(external);
                      } else {
                        openSuggestion(book as Book);
                      }
                    }}
                    className="home-book-card group cursor-pointer text-left border-0 p-0"
                  >
                    <div
                      className={`home-shelf-card h-full flex flex-col items-center px-5 pt-7 pb-6 md:px-6 md:pt-8 md:pb-7 ${
                        isBookInLibrary(title, author) ? 'ring-1 ring-primary/20' : ''
                      }`}
                    >
                      <div className={`home-cover-tilt ${tiltClass} mb-5`}>
                        <img
                          src={book.coverUrl}
                          alt={title}
                          width={400}
                          height={600}
                          loading="lazy"
                          decoding="async"
                          className="home-cover w-full h-full object-cover rounded-sm book-shadow"
                        />
                      </div>

                      <div className="w-full space-y-2 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <span className="px-2 py-0.5 bg-white/90 text-primary font-sans font-semibold text-[9px] tracking-wider uppercase rounded-full border border-surface-container-high">
                            {book.category}
                          </span>
                          {statusLabel && (
                            <span className="px-2 py-0.5 bg-primary text-white font-sans font-bold text-[8px] tracking-widest uppercase rounded-full">
                              {statusLabel}
                            </span>
                          )}
                          {external?.source && (
                            <span className="px-2 py-0.5 bg-secondary text-white font-sans font-bold text-[8px] tracking-widest uppercase rounded-full inline-flex items-center gap-1">
                              <Globe className="w-2 h-2" /> {external.source}
                            </span>
                          )}
                          {external?.downloadSource && (
                            <span className="px-2 py-0.5 bg-emerald-700 text-white font-sans font-bold text-[8px] tracking-widest uppercase rounded-full">
                              Testo
                            </span>
                          )}
                          {(book as Book).extraLabel && !external && (
                            <span className="px-2 py-0.5 bg-secondary text-white font-sans font-bold text-[8px] tracking-widest uppercase rounded-full inline-flex items-center gap-1">
                              <Sparkles className="w-2 h-2" /> {(book as Book).extraLabel}
                            </span>
                          )}
                          {isBookInLibrary(title, author) && (
                            <span className="px-2 py-0.5 bg-green-600 text-white font-sans font-bold text-[8px] tracking-widest uppercase rounded-full inline-flex items-center gap-1">
                              <CheckSquare className="w-2 h-2" /> In libreria
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-lg md:text-xl text-on-surface leading-snug group-hover:text-secondary transition-colors">
                          {title}
                        </h3>
                        <p className="font-sans text-sm text-on-surface-variant/70 italic">di {author}</p>
                        <p className="font-sans text-xs text-on-surface-variant/65 line-clamp-2 leading-relaxed px-1">
                          {book.description}
                        </p>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl py-12 px-6 border border-surface-container-high/45 text-center space-y-3">
              <HelpCircle className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
              <p className="font-serif text-lg text-on-surface">
                {externalSearchError ? 'Nessun risultato disponibile dalle fonti raggiungibili' : 'Nessun libro trovato'}
              </p>
              {externalSearchError && (
                <p className="text-sm text-on-surface-variant">
                  Prova “Tutti i cataloghi” oppure ripeti la ricerca tra poco.
                </p>
              )}
            </div>
          )}
            </>
          )}
        </div>
      </section>

      {contentScope === 'books' && (
      <section className="bg-surface-container-low rounded-3xl p-8 md:p-12 border border-surface-container/50 space-y-8 player-shadow relative overflow-hidden max-w-6xl mx-auto">
        <div className="text-center md:text-left space-y-3">
          <span className="flex items-center justify-center md:justify-start gap-1.5 font-sans font-semibold text-xs tracking-widest text-secondary uppercase">
            <Compass className="w-4 h-4" /> Organizza per umore
          </span>
          <h2 className="font-serif text-2xl md:text-3xl text-on-surface font-medium">Sintonizza la Lettura</h2>
          <p className="font-sans text-sm text-on-surface-variant/80 max-w-2xl">
            Scegli uno stato d’animo: filtriamo i testi della galleria. Aprili con lo stesso collegamento della Home (fonti, import, acquisto) e salvali in{' '}
            <strong className="font-semibold text-on-surface">Da Leggere</strong> nella Libreria.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(MOOD_READING_MAP).map(([id, mood]) => {
                const Icon = VIBE_ICONS[id as keyof typeof VIBE_ICONS] || Compass;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectVibe(id)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-300 flex flex-col gap-2 h-32 justify-between ${
                      selectedVibe === id
                        ? 'bg-secondary text-white border-secondary'
                        : 'bg-white hover:bg-surface-container border-surface-container-high text-on-surface'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <div>
                      <h4 className="font-sans font-semibold text-xs uppercase">{mood.label}</h4>
                      <p className={`mt-1 text-[10px] leading-snug ${selectedVibe === id ? 'text-white/80' : 'text-on-surface-variant/70'}`}>
                        {mood.hint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCustomVibeSubmit} className="flex gap-2">
              <input
                type="text"
                value={customVibeInput}
                onChange={(e) => setCustomVibeInput(e.target.value)}
                placeholder="Descrivi il tuo umore…"
                className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-surface-container-high text-xs outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="px-3 py-2.5 rounded-xl bg-primary text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer"
              >
                Trova
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {!selectedVibe && (
              <div className="bg-white/70 rounded-2xl border border-dashed border-surface-container-high p-6 text-sm text-on-surface-variant">
                Tocca un umore qui a sinistra: appariranno i libri collegati, pronti da aprire e mettere in Da Leggere.
              </div>
            )}

            {selectedVibe && (
              <div className="space-y-3">
                <p className="font-sans text-xs uppercase tracking-widest text-on-surface-variant/70 font-semibold">
                  {selectedMood ? selectedMood.label : 'La tua descrizione'} · {moodBooks.length} letture
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {moodBooks.map((book, index) => {
                    const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                    return (
                      <button
                        key={`mood-${book.id}`}
                        type="button"
                        onClick={() => openSuggestion(book)}
                        className="home-book-card group cursor-pointer text-left border-0 p-0"
                      >
                        <div className="home-shelf-card h-full flex flex-col items-center px-4 pt-6 pb-5">
                          <div className={`home-cover-tilt ${tiltClass} mb-4`}>
                            <img
                              src={book.coverUrl}
                              alt={book.title}
                              width={400}
                              height={600}
                              loading="lazy"
                              decoding="async"
                              className="home-cover w-full h-full object-cover rounded-sm book-shadow"
                            />
                          </div>
                          <div className="w-full space-y-1.5 text-center">
                            <h3 className="font-serif text-base text-on-surface leading-snug group-hover:text-secondary transition-colors">
                              {book.title}
                            </h3>
                            <p className="font-sans text-xs text-on-surface-variant/70 italic">di {book.author}</p>
                            <span className="inline-flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-widest text-secondary">
                              Apri scheda <ArrowRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {onNavigateToLibrary && (
                  <button
                    type="button"
                    onClick={onNavigateToLibrary}
                    className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    Vai alla Libreria → Da Leggere
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      <AnimatePresence>
        {isAddingManual && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-md w-full rounded-2xl p-8 shadow-2xl border border-surface-container-high relative"
            >
              <button type="button" onClick={() => setIsAddingManual(false)} className="absolute top-4 right-4 p-2 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
              <h3 className="font-serif text-2xl font-semibold mb-6">Aggiungi in Da Leggere</h3>
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5">Titolo</label>
                  <input
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5">Autore</label>
                  <input
                    type="text"
                    required
                    value={manualAuthor}
                    onChange={(e) => setManualAuthor(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5">Categoria</label>
                  <select
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border rounded-xl text-sm"
                  >
                    {['Romanzi', 'Classici', 'Poesia', 'Filosofia'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5">Descrizione (Opzionale)</label>
                  <textarea
                    rows={2}
                    value={manualDescription}
                    onChange={(e) => setManualDescription(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5">Carica File (PDF/TXT)</label>
                  <input
                    type="file"
                    accept=".pdf,.txt"
                    onChange={(e) => setManualFile(e.target.files?.[0] || null)}
                    className="w-full px-4 py-2.5 bg-white border rounded-xl text-[10px] file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-3 bg-primary text-white rounded-xl font-bold uppercase tracking-widest text-xs shadow-md mt-4 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Salvataggio...
                    </>
                  ) : (
                    'Salva in Da Leggere'
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {detailTarget && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-2xl w-full rounded-2xl overflow-hidden player-shadow border border-surface-container-high relative max-h-[90vh] flex flex-col"
            >
              <button
                type="button"
                onClick={closeDetail}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full z-10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-32 sm:w-40 flex-shrink-0 mx-auto sm:mx-0">
                    <img src={detailCover} alt={detailTitle} className="w-full rounded-lg shadow-md object-cover aspect-[2/3]" />
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-primary-fixed text-on-primary-fixed-variant font-sans font-semibold text-[10px] tracking-widest uppercase rounded">
                        {detailTarget.kind === 'suggestion' ? 'Suggerimento' : 'Catalogo'}
                      </span>
                      <h3 className="font-serif text-2xl text-on-surface font-medium">{detailTitle}</h3>
                      <p className="font-sans text-sm text-secondary italic">di {detailAuthor}</p>
                    </div>
                    {(activeMatch?.source || selectedExternal?.source) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-secondary text-white text-[8px] font-bold uppercase rounded w-fit mx-auto sm:mx-0">
                        <Globe className="w-2.5 h-2.5" /> {activeMatch?.source || selectedExternal?.source}
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-t border-surface-container-high pt-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="font-serif text-base font-semibold flex items-center gap-2">
                      Introduzione di Rù
                      {isGeneratingIntro && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
                    </h4>
                    {!poeticIntro && !isGeneratingIntro && (
                      <button
                        type="button"
                        onClick={() => handleAskRu(detailTitle, detailAuthor)}
                        className="text-[10px] font-sans font-bold text-secondary hover:text-primary transition-colors flex items-center gap-1 uppercase tracking-widest cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Chiedi a Rù
                      </button>
                    )}
                  </div>
                  <div className="bg-surface-container-low/40 p-4 rounded-lg border-l-4 border-primary italic text-sm text-on-surface-variant/90 min-h-[60px] flex items-center">
                    {isGeneratingIntro ? (
                      <span className="text-xs opacity-50 animate-pulse">Rù sta consultando le stelle per te...</span>
                    ) : (
                      poeticIntro || detailDescription
                    )}
                  </div>
                </div>

                {detailTarget.kind === 'suggestion' && (
                  <div className="border-t border-surface-container-high pt-5 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">
                      <Search className="w-3.5 h-3.5" />
                      Nelle fonti
                    </div>
                    {isResolving ? (
                      <div className="flex items-center gap-2 text-primary/70 text-sm py-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Cerchiamo il titolo nei cataloghi…
                      </div>
                    ) : (
                      <>
                        {resolveError && (
                          <p className="text-xs text-on-surface-variant/80 bg-surface-container-low rounded-xl px-3 py-2">
                            {resolveError}
                          </p>
                        )}
                        {matches.length > 0 && (
                          <div className="space-y-2">
                            {matches.slice(0, 4).map((match) => {
                              const selected = activeMatch?.id === match.id;
                              return (
                                <button
                                  key={`${match.source}-${match.id}`}
                                  type="button"
                                  onClick={() => setActiveMatch(match)}
                                  className={`w-full text-left rounded-xl border px-3 py-2.5 transition cursor-pointer ${
                                    selected
                                      ? 'border-primary bg-primary/5'
                                      : 'border-surface-container-high bg-white hover:bg-surface-container-low'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="font-sans text-sm font-semibold text-on-surface truncate">{match.title}</p>
                                      <p className="font-sans text-xs text-on-surface-variant/70 italic truncate">
                                        {match.author} · {match.source}
                                      </p>
                                    </div>
                                    <span
                                      className={`shrink-0 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                        match.downloadSource ? 'bg-primary text-white' : 'bg-surface-container text-tertiary'
                                      }`}
                                    >
                                      {match.downloadSource ? 'Testo' : 'Scheda'}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {activeMatch?.downloadSource && (
                          <p className="text-xs text-on-surface-variant">
                            Testo integrale da {activeMatch.downloadSource.provider}: verrà copiato nel tuo spazio privato.
                            {activeMatch.downloadSource.license && (
                              <>
                                {' '}
                                Licenza:{' '}
                                <a
                                  href={activeMatch.downloadSource.licenseUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline"
                                >
                                  {activeMatch.downloadSource.license}
                                </a>
                                .
                              </>
                            )}
                          </p>
                        )}
                        {activeMatch?.externalUrl && (
                          <a
                            href={activeMatch.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline uppercase tracking-widest font-bold"
                          >
                            Apri fonte <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                )}

                {detailTarget.kind === 'external' && selectedExternal?.downloadSource && (
                  <p className="text-xs text-on-surface-variant">
                    È disponibile il testo integrale da {selectedExternal.downloadSource.provider}. Verrà copiato nel tuo spazio privato.
                    {selectedExternal.downloadSource.license && (
                      <>
                        {' '}
                        Licenza:{' '}
                        <a
                          href={selectedExternal.downloadSource.licenseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                        >
                          {selectedExternal.downloadSource.license}
                        </a>
                        .
                      </>
                    )}
                  </p>
                )}

                {detailTarget.kind === 'external' && selectedExternal?.externalUrl && (
                  <a
                    href={selectedExternal.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline uppercase tracking-widest font-bold"
                  >
                    Apri fonte <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}

                <div className="border-t border-surface-container-high pt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Dove acquistarlo
                  </div>
                  <p className="font-sans text-xs text-on-surface-variant/80 leading-relaxed">
                    Cataloghi cartacei/online (Mondadori, IBS, Feltrinelli, Amazon). Non è un acquisto dentro Rù.
                    {shownIsbn ? ` ISBN: ${shownIsbn}.` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {buyLinks.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.hint}
                        className="inline-flex items-center gap-1.5 rounded-full border border-surface-container-high bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant hover:border-primary hover:text-primary transition cursor-pointer"
                      >
                        {link.label}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ))}
                  </div>
                </div>

                <div className="border-t border-surface-container-high pt-5 flex flex-wrap gap-3 justify-between items-center">
                  {alreadySaved ? (
                    <div className="flex items-center gap-2 text-green-700 font-sans font-bold text-[10px] uppercase tracking-widest">
                      <CheckSquare className="w-4 h-4" /> Già nella tua Libreria
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isResolving || isSaving}
                      onClick={handleImportFromDetail}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold uppercase flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      {activeMatch?.downloadSource || selectedExternal?.downloadSource
                        ? 'Scarica testo e importa'
                        : activeMatch || detailTarget.kind === 'external'
                          ? 'Salva in Da Leggere'
                          : 'Salva scheda in Da Leggere'}
                    </button>
                  )}
                  {onNavigateToLibrary && (
                    <button
                      type="button"
                      onClick={onNavigateToLibrary}
                      className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant hover:text-primary cursor-pointer"
                    >
                      Vai alla Libreria
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {selectedCinema && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-2xl w-full rounded-2xl overflow-hidden player-shadow border border-surface-container-high relative max-h-[90vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedCinema(null)}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full z-10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-32 sm:w-40 flex-shrink-0 mx-auto sm:mx-0">
                    {selectedCinema.posterUrl ? (
                      <img
                        src={selectedCinema.posterUrl}
                        alt={selectedCinema.title}
                        className="w-full rounded-lg shadow-md object-cover aspect-[2/3]"
                      />
                    ) : (
                      <div className="w-full aspect-[2/3] rounded-lg bg-surface-container flex items-center justify-center">
                        <Film className="w-10 h-10 text-on-surface-variant/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-primary-fixed text-on-primary-fixed-variant font-sans font-semibold text-[10px] tracking-widest uppercase rounded">
                        {selectedCinema.mediaType === 'tv' ? 'Serie' : 'Film'}
                        {selectedCinema.year ? ` · ${selectedCinema.year}` : ''}
                      </span>
                      <h3 className="font-serif text-2xl text-on-surface font-medium">{selectedCinema.title}</h3>
                      {selectedCinema.directors.length > 0 && (
                        <p className="font-sans text-sm text-secondary italic">
                          Regia: {selectedCinema.directors.join(', ')}
                        </p>
                      )}
                      {selectedCinema.genres.length > 0 && (
                        <p className="font-sans text-xs text-on-surface-variant">
                          {selectedCinema.genres.join(' · ')}
                        </p>
                      )}
                      {selectedCinema.rating != null && (
                        <p className="font-sans text-xs text-on-surface-variant/80">
                          Voto TMDB: {selectedCinema.rating}/10
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-surface-container-high pt-5 space-y-2">
                  <h4 className="font-serif text-base font-semibold">Trama</h4>
                  <p className="font-sans text-sm text-on-surface-variant/90 leading-relaxed">
                    {selectedCinema.overview}
                  </p>
                </div>

                <div className="border-t border-surface-container-high pt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">
                    <Clapperboard className="w-3.5 h-3.5" />
                    Dove vederlo (Italia e estero)
                  </div>
                  {(() => {
                    const regions =
                      selectedCinema.providersByRegion
                      && selectedCinema.providersByRegion.length > 0
                        ? selectedCinema.providersByRegion
                        : [
                            {
                              country: 'IT',
                              label: 'Italia',
                              flatrate: selectedCinema.providers.flatrate,
                              rent: selectedCinema.providers.rent,
                              buy: selectedCinema.providers.buy,
                              link: selectedCinema.providers.link,
                            },
                          ];
                    const regionsWithOffers = regions.filter(
                      (region) =>
                        region.flatrate.length + region.rent.length + region.buy.length > 0
                    );
                    if (regionsWithOffers.length === 0) {
                      return (
                        <p className="font-sans text-sm text-on-surface-variant">
                          Nessuna piattaforma elencata al momento (i cataloghi cambiano spesso). Prova YouTube o Internet Archive qui sotto.
                        </p>
                      );
                    }
                    const renderGroup = (
                      regionCode: string,
                      label: string,
                      items: typeof selectedCinema.providers.flatrate
                    ) =>
                      items.length > 0 ? (
                        <div key={`${regionCode}-${label}`} className="space-y-2">
                          <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70">
                            {label}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {items.map((provider) => (
                              <span
                                key={`${regionCode}-${label}-${provider.id}-${provider.name}`}
                                className="inline-flex items-center gap-2 rounded-full border border-surface-container-high bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant"
                              >
                                {provider.logoUrl && (
                                  <img
                                    src={provider.logoUrl}
                                    alt=""
                                    className="w-5 h-5 rounded"
                                    loading="lazy"
                                  />
                                )}
                                {provider.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null;
                    return (
                      <div className="space-y-5">
                        {regionsWithOffers.map((region) => (
                          <div key={region.country} className="space-y-3">
                            <p className="font-sans text-[11px] font-bold uppercase tracking-widest text-primary">
                              {region.label}
                            </p>
                            {renderGroup(region.country, 'In streaming', region.flatrate)}
                            {renderGroup(region.country, 'Noleggio', region.rent)}
                            {renderGroup(region.country, 'Acquisto', region.buy)}
                            {region.link && (
                              <a
                                href={region.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-primary hover:underline cursor-pointer"
                              >
                                JustWatch {region.label} <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {((selectedCinema.youtube && selectedCinema.youtube.length > 0)
                  || (selectedCinema.externalLinks && selectedCinema.externalLinks.length > 0)) && (
                  <div className="border-t border-surface-container-high pt-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">
                      <Film className="w-3.5 h-3.5" />
                      YouTube e videoteche
                    </div>
                    {selectedCinema.youtube && selectedCinema.youtube.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedCinema.youtube.map((clip) => (
                          <a
                            key={clip.id}
                            href={clip.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-surface-container-high bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant hover:border-primary hover:text-primary transition cursor-pointer"
                          >
                            {clip.type}: {clip.name}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                    {selectedCinema.externalLinks && selectedCinema.externalLinks.length > 0 && (
                      <div className="space-y-2">
                        {selectedCinema.externalLinks.map((link) => (
                          <a
                            key={link.id}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={link.hint}
                            className="flex items-start justify-between gap-3 rounded-xl border border-surface-container-high bg-white px-3 py-2.5 hover:border-primary transition cursor-pointer"
                          >
                            <span>
                              <span className="block font-sans text-[11px] font-bold uppercase tracking-widest text-on-surface">
                                {link.label}
                              </span>
                              <span className="block font-sans text-[11px] text-on-surface-variant/80 mt-0.5">
                                {link.hint}
                              </span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 text-on-surface-variant/50 flex-shrink-0 mt-0.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(cinemaAttribution || selectedCinema.sample) && (
                  <p className="font-sans text-[10px] text-on-surface-variant/60 border-t border-surface-container-high pt-4">
                    {cinemaAttribution
                      || 'Dati di esempio. Collega TMDB_API_KEY per risultati e piattaforme aggiornati.'}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {selectedArt && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-2xl w-full rounded-2xl overflow-hidden player-shadow border border-surface-container-high relative max-h-[90vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedArt(null)}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full z-10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-40 sm:w-48 flex-shrink-0 mx-auto sm:mx-0">
                    {selectedArt.imageUrl ? (
                      <img
                        src={selectedArt.imageUrl}
                        alt={selectedArt.title}
                        className="w-full rounded-lg shadow-md object-cover aspect-square"
                      />
                    ) : (
                      <div className="w-full aspect-square rounded-lg bg-surface-container flex items-center justify-center">
                        <Palette className="w-10 h-10 text-on-surface-variant/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <span className="px-2.5 py-0.5 bg-primary-fixed text-on-primary-fixed-variant font-sans font-semibold text-[10px] tracking-widest uppercase rounded">
                      {selectedArt.museum}
                    </span>
                    <h3 className="font-serif text-2xl text-on-surface font-medium">{selectedArt.title}</h3>
                    <p className="font-sans text-sm text-secondary italic">{selectedArt.artist}</p>
                    {selectedArt.date && (
                      <p className="font-sans text-xs text-on-surface-variant">{selectedArt.date}</p>
                    )}
                    {selectedArt.medium && (
                      <p className="font-sans text-xs text-on-surface-variant">{selectedArt.medium}</p>
                    )}
                    {selectedArt.place && (
                      <p className="font-sans text-xs text-on-surface-variant/80">{selectedArt.place}</p>
                    )}
                  </div>
                </div>

                {selectedArt.license && (
                  <p className="font-sans text-xs text-on-surface-variant border-t border-surface-container-high pt-4">
                    Licenza / diritti: {selectedArt.license}
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  <a
                    href={selectedArt.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold uppercase tracking-widest cursor-pointer"
                  >
                    Apri scheda museo <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {artAttribution && (
                  <p className="font-sans text-[10px] text-on-surface-variant/60 border-t border-surface-container-high pt-4">
                    {artAttribution}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {selectedMusic && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-2xl w-full rounded-2xl overflow-hidden player-shadow border border-surface-container-high relative max-h-[90vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedMusic(null)}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full z-10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-40 sm:w-48 flex-shrink-0 mx-auto sm:mx-0">
                    {selectedMusic.coverUrl ? (
                      <img
                        src={selectedMusic.coverUrl}
                        alt={selectedMusic.title}
                        className="w-full rounded-lg shadow-md object-cover aspect-square"
                      />
                    ) : (
                      <div className="w-full aspect-square rounded-lg bg-surface-container flex items-center justify-center">
                        <Music2 className="w-10 h-10 text-on-surface-variant/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <span className="px-2.5 py-0.5 bg-primary-fixed text-on-primary-fixed-variant font-sans font-semibold text-[10px] tracking-widest uppercase rounded">
                      {selectedMusic.kind === 'artist' ? 'Artista' : selectedMusic.type || 'Album'}
                      {selectedMusic.year ? ` · ${selectedMusic.year}` : ''}
                    </span>
                    <h3 className="font-serif text-2xl text-on-surface font-medium">{selectedMusic.title}</h3>
                    <p className="font-sans text-sm text-secondary italic">{selectedMusic.artist}</p>
                  </div>
                </div>

                {selectedMusic.previewUrl && (
                  <div className="border-t border-surface-container-high pt-4 space-y-2">
                    <p className="font-sans text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70">
                      Anteprima (Deezer)
                    </p>
                    <audio controls src={selectedMusic.previewUrl} className="w-full">
                      Anteprima audio non supportata dal browser.
                    </audio>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <a
                    href={selectedMusic.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold uppercase tracking-widest cursor-pointer"
                  >
                    MusicBrainz <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {selectedMusic.links.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-surface-container-high bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant hover:border-primary hover:text-primary transition cursor-pointer"
                    >
                      {link.label}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>

                {musicAttribution && (
                  <p className="font-sans text-[10px] text-on-surface-variant/60 border-t border-surface-container-high pt-4">
                    {musicAttribution}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
