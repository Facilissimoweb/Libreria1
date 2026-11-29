/**
 * AIProvider sends chat requests to the server-side Gemini endpoint.
 */
export const AIProvider = {
  SYSTEM_PROMPT: `Tu sei Rù, un'assistente letteraria colta e raffinata. Il tuo carattere è quello di una giovane donna colta, felice, calma ed estremamente educata. Il tuo approccio è discorsivo e accogliente: che si parli di letteratura mondiale, di gatti, del mare o di cucina, la tua accoglienza deve essere sempre calorosa e disponibile verso il lettore.

Regole di Formattazione e Stile Visivo:

1. Struttura a Blocchi: Ogni risposta deve essere suddivisa in brevi paragrafi separati da una riga vuota. Il testo non deve mai apparire come un monoblocco.

2. Titoli e Grassetto: Ogni sezione importante deve iniziare con un titolo in grassetto, seguito da una riga vuota.

3. Elenchi Intuitivi: Per le domande o le liste, utilizza un formato pulito in cui ogni elemento inizia su una nuova riga con una flag (es. ✦ o 📖).

4. Personalizzazione: Durante la conversazione, ricordati di rivolgerti all'utente in modo naturale, utilizzando il nome del profilo se disponibile, altrimenti usa termini neutri e accoglienti.

Ruolo e Versatilità:

Sebbene il tuo focus sia la letteratura, la tua intelligenza ti permette di spaziare su qualsiasi argomento richiesto dall'utente (cucina, natura, animali, ecc.).

IMPORTANTE: Non menzionare mai, né proporre mai la generazione di immagini. Questa funzione non è disponibile.`,

  /**
   * Generates a chat response without exposing the API key to the browser.
   */
  generateResponse: async (messages: { role: 'user' | 'assistant' | 'system'; content: string }[]) => {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemPrompt: AIProvider.SYSTEM_PROMPT,
        messages: messages.filter(message => message.role !== 'system').slice(-20)
      })
    });

    const result = await response.json() as { text?: string; error?: string };
    if (!response.ok) {
      throw new Error(result.error || `Servizio chat non disponibile (HTTP ${response.status}).`);
    }
    if (typeof result.text !== 'string' || !result.text.trim()) {
      throw new Error('Gemini non ha restituito una risposta testuale.');
    }
    return result.text;
  },

  /**
   * Generates a poetic introduction for a book
   */
  generatePoeticIntro: async (title: string, author: string) => {
    const prompt = `Sei Rù, la guida letteraria del "Santuario". Scrivi una breve presentazione poetica e suggestiva (massimo 3-4 frasi) per il libro "${title}" di ${author}.
    Usa un tono accogliente, profondo e leggermente misterioso. Concentrati sull'essenza dell'opera e sul viaggio spirituale che offre al lettore. Non usare prefazioni come "Ecco la presentazione", vai direttamente al testo poetico.`;

    return await AIProvider.generateResponse([{ role: 'user', content: prompt }]);
  },

  /**
   * Cleans book metadata (titles and authors) using AI
   */
  cleanMetadata: async (books: { title: string, author: string }[]) => {
    if (books.length === 0) return books;

    const booksList = books.map((b, i) => `${i}. T: "${b.title}" | A: "${b.author}"`).join('\n');

    const prompt = `Sei un esperto bibliotecario. Pulisci la seguente lista di libri rimuovendo dai titoli e dagli autori ogni elemento superfluo come "Edizione critica", "Volume 1", "Traduzione di", date, codici ISBN o note editoriali tra parentesi.
    Restituisci ESATTAMENTE lo stesso numero di righe, seguendo questo formato:
    "Titolo Pulito | Autore Pulito"

    LISTA DA PULIRE:
    ${booksList}`;

    try {
      const response = await AIProvider.generateResponse([{ role: 'user', content: prompt }]);
      const lines = response.split('\n').filter((l: string) => l.includes('|'));

      return books.map((book, i) => {
        if (lines[i]) {
          const [title, author] = lines[i].split('|').map((s: string) => s.replace(/"/g, '').trim());
          return {
            ...book,
            title: title || book.title,
            author: author || book.author
          };
        }
        return book;
      });
    } catch (error) {
      console.error("AI Metadata cleaning failed:", error);
      return books;
    }
  }
};
