import { useState, useEffect } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useSwipeable } from 'react-swipeable';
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

export default function App() {
  const { user, isAuthenticated } = useAuth();
  const [currentPage, setCurrentPage] = useState<'home' | 'search' | 'library' | 'diary' | 'profile' | 'reader'>('home');
  const [isChatOpen, setIsChatOpen] = useState(false);

  const pagesOrder: Array<typeof currentPage> = ['home', 'search', 'library', 'reader', 'diary', 'profile'];

  const [books, setBooks] = useState<Book[]>(INITIAL_BOOKS);
  const [activeReaderBookId, setActiveReaderBookId] = useState<string | null>(null);

  // Reset scroll on page change (Forced)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentPage]);

  // Read a specific book
  const handleReadBook = (bookId: string) => {
    setActiveReaderBookId(bookId);
    setCurrentPage('reader');
  };

  // Logic for opening Reader from Menu
  const handleNextPage = () => {
    const currentIndex = pagesOrder.indexOf(currentPage);
    if (currentIndex < pagesOrder.length - 1) {
      const nextPage = pagesOrder[currentIndex + 1];
      if (nextPage === 'reader') {
        handleOpenReaderFromMenu();
      } else {
        setCurrentPage(nextPage);
      }
    }
  };

  const handlePrevPage = () => {
    const currentIndex = pagesOrder.indexOf(currentPage);
    if (currentIndex > 0) {
      setCurrentPage(pagesOrder[currentIndex - 1]);
    }
  };

  const handleOpenReaderFromMenu = async () => {
    if (!isAuthenticated || !user) {
      setCurrentPage('reader');
      return;
    }

    try {
      const readings = await BookService.getUserReadings(user.id);
      if (readings.length > 0) {
        // Find most recently updated (last read) or first one
        const lastRead = [...readings].sort((a, b) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })[0];
        setActiveReaderBookId(lastRead.book_id);
      }
    } catch (err) {
      console.error("Error fetching readings for reader:", err);
    }
    setCurrentPage('reader');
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
          />
        );
      case 'library':
        return (
          <LibraryPage
            onReadBook={handleReadBook}
          />
        );
      case 'diary':
        return (
          <NotesPage />
        );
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
        return <HomePage books={books} onNavigateToLibrary={() => setCurrentPage('library')} onOpenChat={() => setIsChatOpen(true)} />;
    }
  };

  const handlers = useSwipeable({
    onSwipedLeft: () => handleNextPage(),
    onSwipedRight: () => handlePrevPage(),
    preventScrollOnSwipe: true,
    trackMouse: true
  });

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...handlers}
        className="flex flex-col min-h-screen bg-surface selection:bg-primary-fixed/60 selection:text-primary"
      >
        <Navbar
          currentPage={currentPage}
          setCurrentPage={(page) => {
            if (page === 'reader') {
              handleOpenReaderFromMenu();
            } else {
              setCurrentPage(page);
            }
          }}
        />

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

        <Footer onNavigate={setCurrentPage} />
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
