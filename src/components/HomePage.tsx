import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { Book } from '../types';
import { CURATED_HOME_BOOKS } from '../data';
import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookService } from '../utils/database';
import { BookSearchService, ExternalBook } from '../utils/bookSearch';
import { getBuyLinks } from '../utils/buyLinks';

interface HomePageProps {
  books: Book[];
  onNavigateToLibrary: () => void;
  onOpenChat: () => void;
}

const FAQ_ITEMS = [
  {
    question: 'Da dove comincio per usare la biblioteca?',
    answer: 'Dal menu apri Ricerca e scegli “Testi gratuiti integrali” per trovare opere da importare. Dalla scheda puoi scaricare il testo e aggiungerlo alla Libreria; puoi anche caricare un tuo PDF o TXT. Apri poi il libro dalla Libreria per leggere e salvare i progressi.'
  },
  {
    question: 'Devo registrarmi?',
    answer: 'Puoi esplorare il sito, ma per conservare i libri nella tua Libreria, i progressi di lettura e gli appunti ti serve un account. Accedi o registrati dall’Area personale.'
  },
  {
    question: 'Che cosa posso chiedere a Rù?',
    answer: 'Rù è la guida letteraria della chat: puoi chiedere consigli di lettura, approfondimenti e parlare anche di altri argomenti. Gemini aiuta a comporre risposte ampie e organizzate in paragrafi, titoli ed elenchi. Puoi anche chiedere una lettura simbolica dei Tarocchi.'
  },
  {
    question: 'Come funziona il contesto della chat?',
    answer: 'Rù usa Gemini e invia al servizio il contesto degli ultimi 20 messaggi della conversazione, così può rispondere tenendo conto di ciò che vi siete appena detti. Non consulta automaticamente i libri o le note della tua Libreria. La chat non conserva la conversazione dopo aver ricaricato la pagina, ma se accedi puoi salvarla nelle Note con il pulsante “Salva in Note”. Evita di condividere dati personali o sensibili.'
  },
  {
    question: 'Posso parlare invece di scrivere?',
    answer: 'Sì: tocca l’icona del microfono nella chat e consenti l’accesso al microfono quando il browser lo richiede. La voce viene trascritta in testo e inviata a Rù; il riconoscimento vocale dipende dal browser e dai relativi permessi.'
  },
  {
    question: 'Posso scaricare le risposte della chat?',
    answer: 'Sotto ogni risposta di Rù trovi “Scarica”: salva quel singolo messaggio in formato TXT. Al momento non è disponibile il download in PDF né quello dell’intera conversazione.'
  }
];

export default function HomePage({ onNavigateToLibrary, onOpenChat }: HomePageProps) {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [matches, setMatches] = useState<ExternalBook[]>([]);
  const [activeMatch, setActiveMatch] = useState<ExternalBook | null>(null);
  const [commerceIsbn, setCommerceIsbn] = useState<string | undefined>(undefined);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const curatedBooks = CURATED_HOME_BOOKS;
  const heroBook = curatedBooks[0];
  const recommendedBooks = curatedBooks.slice(1);

  const openBookDetails = (book: Book) => {
    setSelectedBook(book);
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

  const currentReadings = readings.filter((r) => r.status === 'Da Leggere').slice(0, 3);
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
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="space-y-16 px-4 md:px-16"
    >
      {user && (
        <section className="max-w-7xl mx-auto pt-8">
          <div className="bg-primary/5 rounded-3xl p-6 md:p-10 border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="font-serif text-3xl text-on-surface">
                Bentornata, <span className="text-primary font-semibold">{profile?.username || 'Lettore'}</span>
              </h2>
              <p className="font-sans text-sm text-on-surface-variant/70 italic">
                Cosa sussurra la tua anima oggi tra queste pagine?
              </p>
            </div>

            <div className="flex-1 flex gap-4 overflow-x-auto pb-2 justify-center md:justify-end w-full">
              {isLoadingReadings ? (
                <div className="flex items-center gap-2 text-primary/50 py-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-xs font-bold uppercase tracking-widest">Caricamento...</span>
                </div>
              ) : currentReadings.length > 0 ? (
                currentReadings.map((r) => (
                  <motion.div
                    key={r.id}
                    whileHover={{ y: -5 }}
                    className="flex-shrink-0 w-24 cursor-pointer"
                    onClick={onNavigateToLibrary}
                  >
                    <img
                      src={r.book?.coverUrl}
                      className="w-full aspect-[2/3] object-cover rounded-lg shadow-sm mb-2"
                      alt={r.book?.title || 'Libro'}
                    />
                    <p className="text-[10px] font-bold text-center truncate px-1 uppercase tracking-tighter text-on-surface-variant">
                      {r.book?.title}
                    </p>
                  </motion.div>
                ))
              ) : (
                <div className="text-xs text-on-surface-variant/40 italic flex items-center gap-2 border border-dashed border-primary/20 px-6 py-4 rounded-2xl">
                  Inizia la tua prossima avventura nella sezione ricerca.
                </div>
              )}
              {readings.length > 0 && (
                <button
                  onClick={onNavigateToLibrary}
                  className="flex-shrink-0 w-24 aspect-[2/3] bg-white rounded-lg border border-primary/20 flex flex-col items-center justify-center gap-2 text-primary hover:bg-primary hover:text-white transition-all cursor-pointer group"
                >
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Libreria</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="py-8 md:py-16 max-w-7xl mx-auto overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          <div className="w-full lg:w-1/2 flex justify-center relative">
            <motion.div
              initial={{ rotate: -5, scale: 0.95 }}
              animate={{ rotate: -2, scale: 1 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              whileHover={{ rotate: 0, scale: 1.03 }}
              className="relative z-10 cursor-pointer"
              onClick={() => openBookDetails(heroBook)}
            >
              <img
                src={heroBook.coverUrl}
                alt={heroBook.title}
                className="w-full max-w-[340px] md:max-w-[380px] rounded-lg book-shadow object-cover transition-transform duration-500"
              />
            </motion.div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[110%] bg-primary-fixed/40 rounded-full blur-[90px] -z-10" />
          </div>

          <div className="w-full lg:w-1/2 space-y-6">
            <div className="space-y-2">
              <span className="flex items-center gap-2 font-sans font-semibold text-xs tracking-widest text-primary-container uppercase">
                <Sparkles className="w-3.5 h-3.5 text-primary-container" />
                Un pensiero per te
              </span>
              <p className="font-sans text-sm font-semibold tracking-widest text-secondary uppercase">
                Buon compleanno, Vale
              </p>
              <h1 className="font-serif text-4xl md:text-5xl text-on-surface leading-tight font-medium">
                {heroBook.title}
              </h1>
              <p className="font-sans font-semibold text-sm text-secondary italic tracking-wider">
                di {heroBook.author}
              </p>
            </div>

            <p className="font-sans text-base md:text-lg text-on-surface-variant/80 leading-relaxed max-w-xl">
              {heroBook.description}
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <button
                onClick={() => openBookDetails(heroBook)}
                className="px-8 py-3.5 border border-secondary text-secondary rounded-full font-sans font-semibold text-sm tracking-wider uppercase hover:bg-secondary/5 transition-all duration-300 cursor-pointer"
              >
                Scopri e importa
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low/60 rounded-3xl py-12 md:py-20 px-6 md:px-12 max-w-7xl mx-auto player-shadow border border-surface-container/20">
        <div className="text-center mb-12 md:mb-16 space-y-2">
          <h2 className="font-serif text-3xl md:text-4xl text-on-surface font-medium">
            Voci giapponesi da scoprire
          </h2>
          <p className="font-sans text-sm md:text-base text-on-surface-variant/80 max-w-2xl mx-auto leading-relaxed">
            Suggerimenti editoriali: aprendo una scheda cerchiamo il titolo nelle fonti (Wikisource, Gutenberg, Liber Liber e cataloghi) così puoi importarlo davvero in Libreria.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {recommendedBooks.map((book, index) => (
            <motion.div
              key={book.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              onClick={() => openBookDetails(book)}
              className="group cursor-pointer flex flex-col items-center"
            >
              <div className="w-full aspect-[3/4] overflow-hidden rounded-xl bg-white mb-4 shadow-sm group-hover:shadow-lg transition-all duration-500 transform group-hover:-translate-y-2">
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
                />
              </div>
              <div className="text-center space-y-1">
                <h3 className="font-sans font-semibold text-base text-on-surface group-hover:text-primary transition-colors duration-300 line-clamp-1 px-1">
                  {book.title}
                </h3>
                <p className="font-sans text-sm text-on-surface-variant/70 italic">{book.author}</p>
                <div className="pt-1">
                  <span className="inline-block px-3 py-0.5 bg-surface-container text-tertiary font-sans font-semibold text-[10px] tracking-widest uppercase rounded-full">
                    {book.category}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto py-4" aria-labelledby="faq-title">
        <div className="text-center mb-8 space-y-2">
          <span className="inline-flex items-center gap-2 text-primary font-sans font-semibold text-xs tracking-widest uppercase">
            <MessageCircle className="w-4 h-4" />
            Una guida per iniziare
          </span>
          <h2 id="faq-title" className="font-serif text-3xl md:text-4xl text-on-surface font-medium">
            Domande frequenti
          </h2>
          <p className="font-sans text-sm md:text-base text-on-surface-variant/80 max-w-2xl mx-auto leading-relaxed">
            Come orientarti nella biblioteca e usare al meglio la chat di Rù.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group rounded-2xl border border-surface-container-high bg-white/70 px-5 md:px-6 shadow-sm"
            >
              <summary className="cursor-pointer list-none py-4 font-sans font-semibold text-on-surface marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {item.question}
                  <span className="text-primary text-xl leading-none transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </span>
              </summary>
              <p className="pb-5 pr-8 font-sans text-sm md:text-base leading-relaxed text-on-surface-variant">
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-sans text-sm font-semibold text-white shadow-sm transition hover:opacity-90 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            Prova la chat di Rù
          </button>
        </div>
      </section>

      <section className="py-12 max-w-4xl mx-auto text-center">
        <div className="bg-surface-container-high/45 rounded-3xl p-8 md:p-12 space-y-6 shadow-sm border border-outline-variant/15 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-2xl" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-secondary/5 rounded-full blur-2xl" />

          <div className="flex justify-center">
            <span className="p-3 bg-surface rounded-full text-primary shadow-sm">
              <Sparkles className="w-7 h-7" />
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl md:text-3xl text-on-surface font-medium">
              Una biblioteca, scelta pensando a te
            </h2>
            <p className="font-sans text-sm text-on-surface-variant/80 max-w-md mx-auto leading-relaxed">
              Ho immaginato questo piccolo spazio per te, Vale: per la tua passione per la letteratura giapponese e per tutte le storie che aspettano di essere scoperte. Spero che ogni libro qui ti regali un momento speciale. Buon compleanno!
            </p>
          </div>
        </div>
      </section>

      <AnimatePresence>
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
