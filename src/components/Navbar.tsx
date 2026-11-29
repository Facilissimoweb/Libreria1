import React, { useState, useEffect } from 'react';
import {
  Home,
  Search,
  Library,
  BookOpen,
  NotebookPen,
  Menu,
  X,
  User,
  Info,
  MessageCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

const INFO_SECTIONS = [
  {
    id: 'account',
    title: "1. ACCEDI",
    icon: <User className="w-6 h-6" />,
    text: "Registrati o accedi dall’Area personale. L’account serve per salvare libri, progressi e appunti; nel profilo trovi anche le tue statistiche."
  },
  {
    id: 'search',
    title: "2. CERCA E AGGIUNGI",
    icon: <Search className="w-6 h-6" />,
    text: "In Ricerca, scegli “Testi gratuiti integrali” per trovare opere scaricabili. Apri una scheda e premi “Scarica testo e importa” per aggiungere il file alla tua libreria. “Salva solo scheda” salva titolo e link, non il testo. “Tutti i cataloghi” include anche anteprime e schede che potrebbero non essere gratuite. Puoi anche caricare un tuo PDF o TXT con “Aggiungi manualmente”."
  },
  {
    id: 'library',
    title: "3. ORGANIZZA",
    icon: <Library className="w-6 h-6" />,
    text: "In Libreria trovi i libri salvati. Puoi aprirli e organizzarli come Preferiti, Da leggere o Letti."
  },
  {
    id: 'reader',
    title: "4. LEGGI",
    icon: <BookOpen className="w-6 h-6" />,
    text: "Apri un libro dalla Libreria per leggere il PDF o il TXT importato. Nel lettore puoi navigare il testo, aggiungere segnalibri e scrivere note; la posizione di lettura viene salvata."
  },
  {
    id: 'diary',
    title: "5. RITROVA NOTE E CHIEDI A RÙ",
    icon: <NotebookPen className="w-6 h-6" />,
    text: "La sezione Note raccoglie i tuoi appunti. Il pulsante della chat Rù, in basso, permette di chiedere consigli o approfondimenti: le funzioni AI sono disponibili quando il servizio è configurato. Non servono per cercare, importare o leggere i libri."
  },
  {
    id: 'chat',
    title: "6. CHAT RÙ: PARLA, APPROFONDISCI, SCARICA",
    icon: <MessageCircle className="w-6 h-6" />,
    text: "Apri la chat dal pulsante in basso a destra. Rù usa Gemini per rispondere con paragrafi, titoli ed elenchi; durante la conversazione considera gli ultimi 20 messaggi, ma non consulta automaticamente i libri o le note della tua Libreria. Se hai effettuato l'accesso, usa “Salva in Note” per conservare tutta la conversazione. Puoi scrivere oppure usare il microfono: la voce viene trascritta e inviata come testo, se il browser supporta la funzione e ha il permesso di accesso. Sotto ogni risposta puoi scaricare quel messaggio in TXT; il PDF e il download dell'intera conversazione non sono disponibili. Evita di condividere dati personali o sensibili."
  }
];

interface NavbarProps {
  currentPage: 'home' | 'search' | 'library' | 'diary' | 'profile' | 'reader';
  setCurrentPage: (page: 'home' | 'search' | 'library' | 'diary' | 'profile' | 'reader') => void;
}

export default function Navbar({ currentPage, setCurrentPage }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const { user, profile } = useAuth();

  // Reset menu and info on navigation
  useEffect(() => {
    setIsMenuOpen(false);
    setIsInfoOpen(false);
  }, [currentPage]);

  const navLinks: { id: 'home' | 'search' | 'library' | 'reader' | 'diary'; label: string; icon: any }[] = [
    { id: 'home', label: 'HOME', icon: Home },
    { id: 'search', label: 'RICERCA', icon: Search },
    { id: 'library', label: 'LIBRERIA', icon: Library },
    { id: 'reader', label: 'LEGGI', icon: BookOpen },
    { id: 'diary', label: 'NOTE', icon: NotebookPen },
  ];

  const displayName = profile?.username || user?.email?.split('@')[0] || 'Utente';

  const handleNavClick = (pageId: 'home' | 'search' | 'library' | 'diary' | 'profile' | 'reader') => {
    setCurrentPage(pageId);
    setIsMenuOpen(false);
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-[20px] md:px-10 h-[75px] md:h-[85px] flex items-center justify-between gap-[24px] md:gap-[35px]">
          <button onClick={() => handleNavClick('home')} className="flex items-center group cursor-pointer shrink-0">
            <img src="/logo.webp" alt="Rù Logo" className="h-[100px] md:h-[100px] w-auto object-contain transition-transform group-hover:scale-105" />
          </button>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3">
            <button
              type="button"
              onClick={() => handleNavClick('search')}
              className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                currentPage === 'search'
                  ? 'bg-[#5B6854] text-white'
                  : 'text-[#5B6854] hover:bg-[#5B6854]/10'
              }`}
              title="Ricerca"
              aria-label="Vai alla ricerca"
            >
              <Search className="w-5 h-5" />
            </button>

            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all font-sans font-black text-[11px] tracking-[0.15em] uppercase cursor-pointer ${
                    isActive
                      ? 'bg-[#5B6854] text-white shadow-sm'
                      : 'text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-stone-400'}`} />
                  {link.label}
                </button>
              );
            })}

            <button
              onClick={() => handleNavClick('profile')}
              className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-all border cursor-pointer ml-1 ${
                currentPage === 'profile'
                  ? 'bg-stone-50 border-[#5B6854]'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="text-right leading-tight">
                <div className="flex flex-col">
                  <p className="text-[11px] font-black text-stone-900 truncate max-w-[120px] uppercase tracking-wider">
                    {displayName}
                  </p>
                  <p className="text-[9px] font-bold text-[#5B6854] uppercase tracking-[0.2em] mt-0.5">PROFILO</p>
                </div>
              </div>
              <div className="w-9 h-9 bg-stone-100 rounded-full flex items-center justify-center overflow-hidden border border-stone-200">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-stone-400" />
                )}
              </div>
            </button>

            <div className="h-6 w-[1px] bg-stone-200 mx-1 lg:mx-2" />

            <button
              onClick={() => setIsInfoOpen(true)}
              className="p-2 text-[#8FA883] hover:bg-[#8FA883]/10 rounded-lg transition-colors cursor-pointer"
              title="Guida all'uso"
              aria-label="Apri la guida all'uso"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile actions: search lens + info + menu */}
          <div className="flex md:hidden items-center gap-1">
            <button
              type="button"
              onClick={() => handleNavClick('search')}
              className={`p-2 rounded-full cursor-pointer ${
                currentPage === 'search' ? 'bg-[#5B6854] text-white' : 'text-[#5B6854] hover:bg-[#5B6854]/10'
              }`}
              aria-label="Vai alla ricerca"
            >
              <Search className="w-6 h-6" />
            </button>
            <button
              onClick={() => setIsInfoOpen(true)}
              className="p-2 text-[#8FA883] cursor-pointer"
              aria-label="Apri la guida all'uso"
            >
              <Info className="w-6 h-6" />
            </button>
            <button
              onClick={() => setIsMenuOpen(true)}
              className="p-2 text-stone-600 hover:bg-stone-100 rounded-lg cursor-pointer"
              aria-label="Apri il menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[85%] bg-white z-[70] shadow-2xl flex flex-col h-[100dvh]"
            >
              <div className="p-6 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
                <div>
                  <h2 className="font-sans font-black tracking-tighter text-2xl uppercase text-[#5B6854]">
                    Rù Menu
                  </h2>
                </div>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="p-2 bg-white rounded-xl shadow-sm border border-stone-100 cursor-pointer"
                >
                  <X className="w-6 h-6 text-stone-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = currentPage === link.id;
                  return (
                    <button
                      key={link.id}
                      onClick={() => handleNavClick(link.id)}
                      className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-sans font-black text-sm tracking-[0.1em] uppercase cursor-pointer ${
                        isActive
                          ? 'bg-[#5B6854] text-white shadow-lg'
                          : 'text-stone-500 active:bg-stone-50'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-stone-400'}`} />
                      {link.label}
                    </button>
                  );
                })}

                <button
                  onClick={() => handleNavClick('profile')}
                  className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-sans font-black text-sm tracking-[0.1em] uppercase cursor-pointer ${
                    currentPage === 'profile'
                      ? 'bg-[#5B6854] text-white shadow-lg'
                      : 'text-stone-500 active:bg-stone-50'
                  }`}
                >
                  <User className={`w-5 h-5 ${currentPage === 'profile' ? 'text-white' : 'text-stone-400'}`} />
                  <div className="text-left leading-tight">
                    <p className="truncate max-w-[200px] font-black">{displayName}</p>
                    <p className={`text-[9px] tracking-[0.2em] font-bold mt-0.5 ${currentPage === 'profile' ? 'text-white/70' : 'text-[#5B6854]'}`}>PROFILO</p>
                  </div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Info Popup Overlay */}
      <AnimatePresence>
        {isInfoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-white flex flex-col h-screen"
          >
            {/* Header Superiore */}
            <div className="shrink-0 flex items-center justify-between p-4 border-b bg-[#5B6854] text-white shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-full">
                  <Info className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="font-sans font-black tracking-tighter text-xl uppercase leading-none">
                    Guida all'uso di Rù
                  </h2>
                  <p className="text-[10px] uppercase tracking-widest opacity-70 mt-1">
                    Guida rapida: cosa puoi fare e come iniziare
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setIsInfoOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                  aria-label="Chiudi la guida"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Contenuto della Guida */}
            <div className="flex-1 overflow-y-auto bg-white min-h-0">
              <div className="max-w-3xl mx-auto p-5 md:p-10 space-y-8 pb-24">
                <section className="rounded-2xl border border-[#8FA883]/25 bg-[#8FA883]/10 p-5 md:p-6">
                  <div className="flex items-start gap-3">
                    <MessageCircle className="mt-1 h-5 w-5 shrink-0 text-[#5B6854]" />
                    <div className="space-y-2">
                      <h3 className="font-sans font-bold text-lg text-[#5B6854]">La tua biblioteca digitale personale</h3>
                      <p className="text-sm md:text-base leading-relaxed text-stone-700">
                        Rù ti aiuta a trovare libri, aggiungere testi gratuiti o file personali, leggerli e conservare progressi, segnalibri e appunti.
                      </p>
                      <p className="text-sm leading-relaxed text-stone-700">
                        Home riepiloga le tue attività; usa il menu per passare alle altre sezioni. <strong>Il percorso più semplice:</strong> accedi → cerca un testo gratuito → importalo → aprilo dalla Libreria.
                      </p>
                    </div>
                  </div>
                </section>
                {INFO_SECTIONS.map((section, idx) => (
                  <motion.section
                    key={section.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="relative pl-14"
                  >
                    <div className="absolute left-0 top-0 p-3 bg-stone-50 border border-stone-200 rounded-xl shadow-sm text-[#5B6854]">
                      {section.icon}
                    </div>
                    <h3 className="font-sans font-black text-lg md:text-xl mb-2 text-[#5B6854] tracking-tight">
                      {section.title}
                    </h3>
                    <p className="text-stone-600 leading-relaxed text-sm md:text-base font-medium">
                      {section.text}
                    </p>
                  </motion.section>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
