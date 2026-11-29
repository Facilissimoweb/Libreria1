import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './components/HomePage';
import SearchPage from './components/SearchPage';
import LibraryPage from './components/LibraryPage';
import NotesPage from './components/NotesPage';
import ReaderPage from './components/ReaderPage';
import PersonalPage from './components/PersonalPage';
import RuChat from './components/RuChat';

import { INITIAL_BOOKS } from './data';
import { Book } from './types';
import { BookService } from './utils/database';
import { useAuth } from './context/AuthContext';
import { AppPage, pageToPath, readPageFromLocation } from './utils/appRoutes';

export default function App() {
  const { user, isAuthenticated } = useAuth();
  const [currentPage, setCurrentPageState] = useState<AppPage>(() => readPageFromLocation());
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [books] = useState<Book[]>(INITIAL_BOOKS);
  const [activeReaderBookId, setActiveReaderBookId] = useState<string | null>(null);

  const setCurrentPage = useCallback((page: AppPage, options?: { replace?: boolean }) => {
    setCurrentPageState(page);
    const nextPath = pageToPath(page);
    if (typeof window === 'undefined') return;
    if (window.location.pathname === nextPath) return;
    const method = options?.replace ? 'replaceState' : 'pushState';
    window.history[method]({ page }, '', nextPath);
  }, []);

  // Keep SPA page in sync with browser URL (pull-to-refresh / back / forward)
  useEffect(() => {
    const onPopState = () => {
      setCurrentPageState(readPageFromLocation());
    };
    window.addEventListener('popstate', onPopState);

    // Normalize first paint if we landed on a deep link without history state
    const initial = readPageFromLocation();
    if (window.location.pathname !== pageToPath(initial)) {
      window.history.replaceState({ page: initial }, '', pageToPath(initial));
    } else if (!window.history.state?.page) {
      window.history.replaceState({ page: initial }, '', pageToPath(initial));
    }

    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Reset scroll on page change (Forced)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentPage]);

  // Read a specific book
  const handleReadBook = (bookId: string) => {
    setActiveReaderBookId(bookId);
    setCurrentPage('reader');
  };

  const handleOpenReaderFromMenu = async () => {
    if (!isAuthenticated || !user) {
      setCurrentPage('reader');
      return;
    }

    try {
      const readings = await BookService.getUserReadings(user.id);
      if (readings.length > 0) {
        const lastRead = [...readings].sort((a, b) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })[0];
        setActiveReaderBookId(lastRead.book_id);
      }
    } catch (err) {
      console.error('Error fetching readings for reader:', err);
    }
    setCurrentPage('reader');
  };

  const navigateFromChrome = (page: AppPage) => {
    if (page === 'reader') {
      void handleOpenReaderFromMenu();
      return;
    }
    setCurrentPage(page);
  };

  const renderActivePage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomePage
            books={books}
            onNavigateToLibrary={() => setCurrentPage('library')}
            onOpenChat={() => setIsChatOpen(true)}
          />
        );
      case 'search':
        return (
          <SearchPage
            books={books}
            onNavigateToLibrary={() => setCurrentPage('library')}
          />
        );
      case 'library':
        return <LibraryPage onReadBook={handleReadBook} />;
      case 'diary':
        return <NotesPage />;
      case 'reader':
        return (
          <ReaderPage
            bookId={activeReaderBookId}
            onNavigateToLibrary={() => setCurrentPage('library')}
          />
        );
      case 'profile':
        return (
          <PersonalPage
            onNavigateToHome={() => setCurrentPage('home')}
            onNavigateToLibrary={() => setCurrentPage('library')}
            onNavigateToDiary={() => setCurrentPage('diary')}
          />
        );
      default:
        return (
          <HomePage
            books={books}
            onNavigateToLibrary={() => setCurrentPage('library')}
            onOpenChat={() => setIsChatOpen(true)}
          />
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell flex flex-col min-h-screen bg-surface selection:bg-primary-fixed/60 selection:text-primary">
        <Navbar currentPage={currentPage} setCurrentPage={navigateFromChrome} />

        <main className="flex-grow pb-20 md:pb-8 layout-wrapper">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              {renderActivePage()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={navigateFromChrome} />
        <RuChat
          isOpen={isChatOpen}
          onOpen={() => setIsChatOpen(true)}
          onClose={() => setIsChatOpen(false)}
          onNavigateToProfile={() => {
            setIsChatOpen(false);
            setCurrentPage('profile');
          }}
        />
      </div>
    </MotionConfig>
  );
}
