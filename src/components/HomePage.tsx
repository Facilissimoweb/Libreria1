import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  ArrowRight,
  Loader2,
  MessageCircle,
  Plus,
  CheckSquare,
  Globe,
  ExternalLink,
  Search,
  ShoppingBag,
  Palette,
  RefreshCw,
} from 'lucide-react';
import { Book } from '../types';
import { CURATED_HOME_BOOKS } from '../data';
import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookService } from '../utils/database';
import { BookSearchService, ExternalBook } from '../utils/bookSearch';
import { getBuyLinks } from '../utils/buyLinks';
import { ArtSearchService, ArtWork } from '../utils/artSearch';

const FEATURED_ART_QUERIES = [
  'impressionism',
  'renaissance painting',
  'japanese woodblock',
  'landscape oil',
  'portrait painting',
  'sculpture marble',
  'still life',
  'medieval manuscript',
  'photography portrait',
  'drawing ink',
  'dutch golden age',
  'modern sculpture',
  'water lily',
  'egyptian art',
  'baroque painting',
];

const shuffleList = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const pickArtQuery = (exclude?: string) => {
  const pool = exclude
    ? FEATURED_ART_QUERIES.filter((query) => query !== exclude)
    : FEATURED_ART_QUERIES;
  return pool[Math.floor(Math.random() * pool.length)] || FEATURED_ART_QUERIES[0];
};

interface HomePageProps {
  books: Book[];
  onNavigateToLibrary: () => void;
  onOpenChat: () => void;
}

const FAQ_ITEMS = [
  {
    question: 'Da dove comincio?',
    answer:
      'Apri Ricerca: in Libri puoi importare testi gratuiti (Wikisource, Gutenberg, Liber Liber) o esplorare i cataloghi; in Cinema trovi film e documentari con piattaforme di visione. Dalla Home scorrono anche i tuoi titoli in Da Leggere, se hai fatto accesso.',
  },
  {
    question: 'Devo registrarmi?',
    answer:
      'Puoi esplorare liberamente. Per salvare libri, progressi e note serve un account. Dopo la registrazione Supabase invia un’email di conferma: solo dopo averla aperta l’account è attivo.',
  },
  {
    question: 'Chi è Rù?',
    answer:
      'Rù è la guida letteraria della chat: consigli di lettura, approfondimenti, curiosità e, se vuoi, una lettura simbolica dei Tarocchi. Le risposte arrivano tramite Gemini.',
  },
  {
    question: 'Come funziona la chat?',
    answer:
      'Rù tiene conto degli ultimi 20 messaggi della conversazione. Non legge da sola la tua Libreria. Ricaricando la pagina la chat si azzera; se sei connesso puoi salvarla in Note. Evita di condividere dati personali o sensibili.',
  },
  {
    question: 'Posso parlare invece di scrivere?',
    answer:
      'Sì: usa il microfono in chat e concedi il permesso al browser. La voce viene trascritta e inviata a Rù.',
  },
  {
    question: 'Posso scaricare le risposte?',
    answer:
      'Sotto ogni risposta di Rù c’è “Scarica” (TXT per quel messaggio). Non c’è ancora il download PDF né dell’intera conversazione.',
  },
  {
    question: 'I download sono legali? Fate pirateria?',
    answer:
      'No. Rù non ospita né promuove copie abusive. Dove è possibile importare o scaricare un testo, lo facciamo solo da fonti che dichiarano pubblico dominio, licenze aperte (Creative Commons / open access) o altri usi leciti. Cinema, arte e musica puntano a cataloghi e piattaforme ufficiali: resta tua responsabilità rispettare i termini di ciascun sito e non circolare materiale protetto senza permesso.',
  },
];

const bookKey = (book: Pick<Book, 'title' | 'author'>) =>
  `${book.title.toLowerCase().trim()}|${book.author.toLowerCase().trim()}`;

export default function HomePage({ onNavigateToLibrary, onOpenChat }: HomePageProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [matches, setMatches] = useState<ExternalBook[]>([]);
  const [activeMatch, setActiveMatch] = useState<ExternalBook | null>(null);
  const [commerceIsbn, setCommerceIsbn] = useState<string | undefined>(undefined);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [featuredArt, setFeaturedArt] = useState<ArtWork[]>([]);
  const [featuredArtQuery, setFeaturedArtQuery] = useState(() => pickArtQuery());
  const [featuredArtAttribution, setFeaturedArtAttribution] = useState<string | undefined>();
  const [isLoadingFeaturedArt, setIsLoadingFeaturedArt] = useState(true);
  const [featuredArtError, setFeaturedArtError] = useState<string | null>(null);
  const [selectedArt, setSelectedArt] = useState<ArtWork | null>(null);
  const [artRefreshKey, setArtRefreshKey] = useState(0);

  const curatedBooks = CURATED_HOME_BOOKS;

  const openBookDetails = (book: Book) => {
    setSelectedBook(book);
  };

  const closeArtDetails = () => setSelectedArt(null);

  const refreshFeaturedArt = () => {
    setFeaturedArtQuery((current) => pickArtQuery(current));
    setArtRefreshKey((key) => key + 1);
  };

  const closeBookDetails = () => {
    setSelectedBook(null);
    setMatches([]);
    setActiveMatch(null);
    setCommerceIsbn(undefined);
    setResolveError(null);
    setIsResolving(false);
  };

  const { data: readings = [], isLoading: isLoadingReadings } = useQuery({
    queryKey: ['readings', user?.id],
    queryFn: () => BookService.getUserReadings(user!.id),
    enabled: !!user,
  });

  const toReadBooks = useMemo(() => {
    return readings
      .filter((reading) => reading.status === 'Da Leggere' && reading.book)
      .map((reading) => ({
        ...reading.book!,
        status: 'Da Leggere' as const,
        extraLabel: 'Da Leggere',
        sourceType: reading.source_type,
        filePath: reading.file_path,
        externalUrl: reading.external_url || reading.book?.externalUrl,
      }));
  }, [readings]);

  /** Hero carousel: user's Da Leggere first, then curated picks (deduped). */
  const rotatingBooks = useMemo(() => {
    const list: Book[] = [];
    const seen = new Set<string>();
    const add = (book: Book) => {
      const key = bookKey(book);
      if (seen.has(key)) return;
      seen.add(key);
      list.push(book);
    };
    toReadBooks.forEach(add);
    curatedBooks.forEach(add);
    const merged = list.length > 0 ? list : curatedBooks;
    return merged.slice(0, 12);
  }, [toReadBooks, curatedBooks]);

  useEffect(() => {
    setHeroIndex(0);
  }, [rotatingBooks.length, user?.id]);

  useEffect(() => {
    if (rotatingBooks.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((index) => (index + 1) % rotatingBooks.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [rotatingBooks.length]);

  useEffect(() => {
    let cancelled = false;
    const loadFeaturedArt = async () => {
      setIsLoadingFeaturedArt(true);
      setFeaturedArtError(null);
      try {
        const response = await ArtSearchService.search(featuredArtQuery);
        if (cancelled) return;
        const withImage = response.results.filter((work) => Boolean(work.imageUrl));
        const pool = withImage.length > 0 ? withImage : response.results;
        const picked = shuffleList(pool).slice(0, 6);
        if (picked.length === 0) {
          setFeaturedArtError('Nessuna opera disponibile al momento.');
          setFeaturedArt([]);
        } else {
          setFeaturedArt(picked);
        }
        setFeaturedArtAttribution(response.attribution || response.error);
      } catch (error) {
        if (cancelled) return;
        setFeaturedArt([]);
        setFeaturedArtError(
          error instanceof Error ? error.message : 'Cataloghi d’arte non disponibili al momento.'
        );
      } finally {
        if (!cancelled) setIsLoadingFeaturedArt(false);
      }
    };
    void loadFeaturedArt();
    return () => {
      cancelled = true;
    };
  }, [featuredArtQuery, artRefreshKey]);

  const heroBook = rotatingBooks[heroIndex % rotatingBooks.length] ?? curatedBooks[0];
  const heroIsToRead = heroBook?.extraLabel === 'Da Leggere' || heroBook?.status === 'Da Leggere';

  const isBookInLibrary = (title: string, author: string) =>
    readings.some(
      (r) =>
        r.book?.title.toLowerCase() === title.toLowerCase() &&
        r.book?.author.toLowerCase() === author.toLowerCase()
    );

  useEffect(() => {
    if (!selectedBook) return;

    let cancelled = false;
    const resolve = async () => {
      setIsResolving(true);
      setResolveError(null);
      setMatches([]);
      setActiveMatch(null);
      setCommerceIsbn(undefined);
      try {
        const found = await BookSearchService.resolveSuggestion(selectedBook.title, selectedBook.author);
        if (cancelled) return;
        setMatches(found);
        setActiveMatch(found[0] ?? null);
        const isbnFromMatch = found.find((book) => book.isbn)?.isbn;
        if (isbnFromMatch) {
          setCommerceIsbn(isbnFromMatch);
        } else {
          const meta = await BookSearchService.lookupCommerceMeta(selectedBook.title, selectedBook.author);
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
  }, [selectedBook]);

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
          ? 'Testo integrale scaricato e aggiunto alla tua libreria.'
          : 'Scheda salvata. Il testo completo non è disponibile per il download da questa fonte.'
      );
      closeBookDetails();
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
      alert('Scheda aggiunta alla tua libreria. Potrai importare il testo più tardi da Ricerca.');
      closeBookDetails();
    },
    onError: (error: Error) => {
      alert(`Errore durante il salvataggio: ${error.message}`);
    },
  });

  const handleImport = () => {
    if (!user) {
      alert('Accedi per salvare i libri nella tua libreria.');
      return;
    }
    if (activeMatch) {
      importMutation.mutate(activeMatch);
      return;
    }
    if (selectedBook) {
      saveSuggestionCardMutation.mutate(selectedBook);
    }
  };

  const currentReadings = toReadBooks.slice(0, 6);
  const selectedAlreadySaved = selectedBook
    ? isBookInLibrary(selectedBook.title, selectedBook.author) ||
      (activeMatch ? isBookInLibrary(activeMatch.title, activeMatch.author) : false)
    : false;
  const isSaving = importMutation.isPending || saveSuggestionCardMutation.isPending;
  const buyLinks = selectedBook
    ? getBuyLinks({
        title: activeMatch?.title || selectedBook.title,
        author: activeMatch?.author || selectedBook.author,
        isbn: activeMatch?.isbn || commerceIsbn,
      })
    : [];
  const shownIsbn = activeMatch?.isbn || commerceIsbn;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-20 md:space-y-28"
    >
      <section className="home-gift-hero px-4 md:px-16 pt-6 md:pt-10">
        <div
          className="home-gift-hero__wash"
          style={{ backgroundImage: `url(${heroBook.coverUrl})` }}
          aria-hidden="true"
        />
        <div className="home-gift-hero__veil" aria-hidden="true" />

        <div className="max-w-7xl mx-auto">
          {user && (
            <div className="mb-10 md:mb-14 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
              <div className="space-y-1">
                <p className="font-serif text-2xl md:text-3xl text-on-surface">Ciao, sono Rù</p>
                <p className="font-sans text-sm text-on-surface-variant/75">
                  {toReadBooks.length > 0
                    ? `Hai ${toReadBooks.length} ${toReadBooks.length === 1 ? 'titolo' : 'titoli'} in Da Leggere: scorrono anche qui in Home.`
                    : 'Quando aggiungi titoli in Da Leggere, li farò scorrere anche qui.'}
                </p>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {isLoadingReadings ? (
                  <div className="flex items-center gap-2 text-primary/50 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                ) : currentReadings.length > 0 ? (
                  <>
                    {currentReadings.map((book) => (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => openBookDetails(book)}
                        className="flex-shrink-0 w-16 cursor-pointer text-left"
                      >
                        <img
                          src={book.coverUrl}
                          className="w-full aspect-[2/3] object-cover rounded-md shadow-sm mb-1"
                          alt={book.title || 'Libro'}
                        />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={onNavigateToLibrary}
                      className="flex-shrink-0 w-16 aspect-[2/3] rounded-md border border-primary/25 text-primary flex items-center justify-center cursor-pointer hover:bg-primary hover:text-white transition"
                      aria-label="Apri la libreria"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          )}

          <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-16 pb-10 md:pb-16">
            <div className="relative w-full lg:w-[44%] flex justify-center">
              <AnimatePresence mode="wait">
                <motion.button
                  key={heroBook.id}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  onClick={() => openBookDetails(heroBook)}
                  className="relative cursor-pointer bg-transparent border-0 p-0"
                >
                  <img
                    src={heroBook.coverUrl}
                    alt={heroBook.title}
                    width={900}
                    height={1348}
                    decoding="async"
                    className="home-cover w-full max-w-[280px] md:max-w-[320px] rounded-sm book-shadow object-cover"
                  />
                </motion.button>
              </AnimatePresence>
            </div>

            <div className="w-full lg:w-[56%] space-y-6 text-center lg:text-left">
              <div className="space-y-4">
                <h1 className="font-serif text-4xl md:text-6xl text-on-surface leading-[1.08] font-medium">
                  Ciao, sono Rù
                </h1>
                <p className="home-letter text-lg md:text-xl text-on-surface-variant max-w-xl mx-auto lg:mx-0">
                  La tua guida tra libri, film e documentari: esplora, salva in Libreria e chiedimi consiglio quando vuoi.
                </p>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`copy-${heroBook.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.45 }}
                  className="pt-2 space-y-2 max-w-xl mx-auto lg:mx-0"
                >
                  {heroIsToRead && (
                    <span className="inline-flex px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary font-sans text-[10px] font-bold uppercase tracking-widest">
                      Dalla tua lista Da Leggere
                    </span>
                  )}
                  <p className="font-serif text-2xl md:text-3xl text-on-surface leading-snug">
                    {heroBook.title}
                  </p>
                  <p className="font-sans text-sm text-on-surface-variant/80 italic">
                    di {heroBook.author}
                  </p>
                  <p className="font-sans text-sm md:text-base text-on-surface-variant/80 leading-relaxed pt-1">
                    {heroBook.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              {rotatingBooks.length > 1 && (
                <div className="flex items-center justify-center lg:justify-start gap-1.5 flex-wrap">
                  {rotatingBooks.map((book, index) => (
                    <button
                      key={`dot-${book.id}`}
                      type="button"
                      onClick={() => setHeroIndex(index)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        index === heroIndex
                          ? 'w-6 bg-secondary'
                          : 'w-1.5 bg-on-surface-variant/30'
                      }`}
                      aria-label={`Mostra ${book.title}`}
                    />
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => openBookDetails(heroBook)}
                  className="px-7 py-3 bg-secondary text-white rounded-full font-sans text-sm font-medium hover:opacity-90 transition cursor-pointer"
                >
                  Apri questo libro
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="px-6 py-3 text-on-surface-variant font-sans text-sm underline-offset-4 hover:underline cursor-pointer"
                >
                  Parla con me
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 md:px-16" aria-labelledby="featured-art-title">
        <div className="max-w-7xl mx-auto">
          <div className="mb-10 md:mb-14 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="max-w-2xl">
              <h2
                id="featured-art-title"
                className="font-serif text-3xl md:text-4xl text-on-surface font-medium"
              >
                In evidenza
              </h2>
              <p className="mt-3 font-sans text-sm md:text-base text-on-surface-variant/80 leading-relaxed">
                Opere dai cataloghi museali (Met, Art Institute of Chicago). A ogni visita ne scegliamo altre a caso —
                i libri restano nell’hero. Tocca una card per aprire la scheda ufficiale.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshFeaturedArt}
              disabled={isLoadingFeaturedArt}
              className="inline-flex items-center gap-2 self-start md:self-auto rounded-full border border-primary/20 bg-white/70 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary transition hover:bg-primary hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFeaturedArt ? 'animate-spin' : ''}`} />
              Altra selezione
            </button>
          </div>

          {isLoadingFeaturedArt && featuredArt.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-16 text-primary/70 text-sm">
              <Loader2 className="w-5 h-5 animate-spin" />
              Carico opere dai musei…
            </div>
          ) : featuredArtError && featuredArt.length === 0 ? (
            <div className="rounded-2xl border border-surface-container-high bg-white px-6 py-12 text-center space-y-3">
              <Palette className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
              <p className="font-serif text-lg text-on-surface">Cataloghi non disponibili</p>
              <p className="font-sans text-sm text-on-surface-variant">{featuredArtError}</p>
              <button
                type="button"
                onClick={refreshFeaturedArt}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-white cursor-pointer"
              >
                Riprova
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-7">
              {featuredArt.map((work, index) => {
                const tiltClass = index % 2 === 0 ? 'home-cover-tilt--left' : 'home-cover-tilt--right';
                return (
                  <motion.button
                    key={work.id}
                    type="button"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ delay: index * 0.06, duration: 0.45 }}
                    onClick={() => setSelectedArt(work)}
                    className="home-book-card group cursor-pointer text-left border-0 p-0"
                  >
                    <div className="home-shelf-card h-full flex flex-col items-center px-5 pt-7 pb-6 md:px-6 md:pt-8 md:pb-7">
                      <div className={`home-cover-tilt ${tiltClass} mb-5`}>
                        {work.imageUrl ? (
                          <img
                            src={work.imageUrl}
                            alt={work.title}
                            width={900}
                            height={1400}
                            loading="lazy"
                            decoding="async"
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
                        <h3 className="font-serif text-lg md:text-xl text-on-surface leading-snug group-hover:text-secondary transition-colors">
                          {work.title}
                        </h3>
                        <p className="font-sans text-sm text-on-surface-variant/70 italic">{work.artist}</p>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {featuredArtAttribution && featuredArt.length > 0 && (
            <p className="mt-6 font-sans text-[10px] text-on-surface-variant/60 max-w-3xl">
              {featuredArtAttribution}
            </p>
          )}
        </div>
      </section>

      <section className="px-4 md:px-16">
        <div className="max-w-2xl mx-auto">
          <div className="home-letter-card text-center space-y-5 px-6 py-9 md:px-10 md:py-11">
            <Sparkles className="w-5 h-5 text-secondary mx-auto" />
            <p className="font-serif text-3xl md:text-4xl text-on-surface">Ciao, sono Rù</p>
            <p className="home-letter text-xl md:text-2xl text-on-surface">
              Questo è uno spazio per leggere, cercare e tenere traccia delle storie che ti interessano — libri, film e documentari.
            </p>
            <p className="font-sans text-sm text-on-surface-variant/75 leading-relaxed">
              Accedi per salvare i progressi; scrivimi in chat quando vuoi un consiglio.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 md:px-16 pb-8" aria-labelledby="faq-title">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 space-y-2">
            <h2 id="faq-title" className="font-serif text-3xl text-on-surface font-medium">
              Informazioni
            </h2>
            <p className="font-sans text-sm text-on-surface-variant/80 leading-relaxed">
              Come orientarti in Libreria, Ricerca e chat.
            </p>
          </div>

          <aside
            className="mb-8 rounded-2xl border border-primary/15 bg-primary/5 px-5 py-4 space-y-2"
            aria-label="Disclaimer sul diritto d’autore"
          >
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-primary">
              Diritto d’autore e uso lecito
            </p>
            <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
              Rù non fa pirateria: non distribuisce copie abusive di opere protette. I download e gli import,
              dove disponibili, riguardano materiale in <strong className="font-semibold text-on-surface">pubblico dominio</strong>,
              con <strong className="font-semibold text-on-surface">licenze aperte</strong> (Creative Commons / open access)
              o altrimenti utilizzabile in modo lecito secondo le fonti. Ti chiediamo di gestire i file con responsabilità:
              rispetta le licenze indicate e non condividere contenuti protetti senza autorizzazione.
            </p>
          </aside>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="home-faq-card group"
              >
                <summary className="cursor-pointer list-none px-5 py-4 font-sans font-medium text-on-surface marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.question}
                    <span className="text-secondary text-lg leading-none transition-transform group-open:rotate-45 shrink-0" aria-hidden="true">
                      +
                    </span>
                  </span>
                </summary>
                <p className="px-5 pb-5 pr-10 font-sans text-sm leading-relaxed text-on-surface-variant">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-sans text-sm font-medium text-white transition hover:opacity-90 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Scrivi a Rù
            </button>
          </div>
        </div>
      </section>

      <AnimatePresence>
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
                onClick={closeArtDetails}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full text-on-surface-variant hover:text-on-surface transition-all cursor-pointer z-10"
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

                {featuredArtAttribution && (
                  <p className="font-sans text-[10px] text-on-surface-variant/60 border-t border-surface-container-high pt-4">
                    {featuredArtAttribution}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {selectedBook && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface max-w-2xl w-full rounded-2xl overflow-hidden player-shadow border border-surface-container-high relative max-h-[90vh] flex flex-col"
            >
              <button
                onClick={closeBookDetails}
                className="absolute top-4 right-4 p-2 bg-surface-container/50 hover:bg-surface-container rounded-full text-on-surface-variant hover:text-on-surface transition-all cursor-pointer z-10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="overflow-y-auto p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-32 sm:w-40 flex-shrink-0 mx-auto sm:mx-0">
                    <img
                      src={activeMatch?.coverUrl || selectedBook.coverUrl}
                      alt={selectedBook.title}
                      className="w-full rounded-lg shadow-md object-cover aspect-[2/3]"
                    />
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <div className="space-y-1">
                      <span className="px-2.5 py-0.5 bg-primary-fixed text-on-primary-fixed-variant font-sans font-semibold text-[10px] tracking-widest uppercase rounded">
                        Suggerimento
                      </span>
                      <h3 className="font-serif text-2xl text-on-surface font-medium">{selectedBook.title}</h3>
                      <p className="font-sans text-sm text-secondary italic">di {selectedBook.author}</p>
                    </div>
                    {activeMatch?.source && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-secondary text-white text-[8px] font-bold uppercase rounded w-fit mx-auto sm:mx-0">
                        <Globe className="w-2.5 h-2.5" /> {activeMatch.source}
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-t border-surface-container-high pt-5 space-y-3">
                  <h4 className="font-serif text-base text-on-surface font-semibold">Trama e temi</h4>
                  <p className="font-sans text-sm text-on-surface-variant/80 leading-relaxed italic">
                    {activeMatch?.description || selectedBook.description}
                  </p>
                </div>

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
                                    <p className="font-sans text-sm font-semibold text-on-surface truncate">
                                      {match.title}
                                    </p>
                                    <p className="font-sans text-xs text-on-surface-variant/70 italic truncate">
                                      {match.author} · {match.source}
                                    </p>
                                  </div>
                                  <span
                                    className={`shrink-0 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                      match.downloadSource
                                        ? 'bg-primary text-white'
                                        : 'bg-surface-container text-tertiary'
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
                          Testo integrale da {activeMatch.downloadSource.provider}: verrà copiato nel tuo spazio
                          privato. I diritti restano legati alla fonte.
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

                <div className="border-t border-surface-container-high pt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Dove acquistarlo
                  </div>
                  <p className="font-sans text-xs text-on-surface-variant/80 leading-relaxed">
                    Apro i cataloghi cartacei/online (Mondadori, IBS, Feltrinelli, Amazon) così puoi verificare se
                    c’è un’edizione da comprare. Non è un acquisto dentro Rù: ti porta al negozio.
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
                  {selectedAlreadySaved ? (
                    <div className="flex items-center gap-2 text-green-700 font-sans font-bold text-[10px] uppercase tracking-widest">
                      <CheckSquare className="w-4 h-4" /> Già nella tua Libreria
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isResolving || isSaving}
                      onClick={handleImport}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold uppercase flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      {activeMatch?.downloadSource
                        ? 'Scarica testo e importa'
                        : activeMatch
                          ? 'Salva solo scheda'
                          : 'Salva scheda suggerita'}
                    </button>
                  )}
                  {!selectedAlreadySaved && (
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
      </AnimatePresence>
    </motion.div>
  );
}
