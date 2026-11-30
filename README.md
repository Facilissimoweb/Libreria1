<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/939035cf-4bd6-4efd-9987-f4bbccf1d79c

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copia [.env.example](.env.example) in `.env.local` e configura:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY` per la chat Rù (chiave server-side; non usare il prefisso `VITE_`)
   - `TMDB_API_KEY` per film/documentari e piattaforme IT (chiave server-side; senza chiave la ricerca Cinema usa dati di esempio)
3. Run the app:
   `npm run dev`

In Vercel, configura `GEMINI_API_KEY` e `TMDB_API_KEY` in Environment Variables per Production e Preview. La chat usa Gemini 3.5 Flash-Lite; la quota gratuita ha limiti e Google può usare i contenuti per migliorare i propri prodotti. Le richieste passano da `/api/chat` e `/api/movies`, quindi le chiavi non vengono inviate al browser.

### Cinema (TMDB)

In Ricerca → **Cinema** puoi cercare film e documentari in italiano (locandine, trama, regia, genere) e vedere dove sono disponibili in streaming/noleggio/acquisto in Italia. I dati arrivano da [TMDB](https://www.themoviedb.org/) (language=it-IT + `/watch/providers` filtrato su IT): una sola API copre schede e piattaforme, senza bisogno di Watchmode. Senza `TMDB_API_KEY` l’app mostra titoli di esempio.

## Configurazione Supabase

Nel progetto Supabase, apri SQL Editor e esegui [SUPABASE_CONSOLIDATED.sql](SUPABASE_CONSOLIDATED.sql).
Lo script crea o aggiorna profili, libri, letture, note, segnalibri e il bucket privato `library-files`.

## Importazione dei testi

La ricerca predefinita mostra testi integrali importabili da Wikisource, Project Gutenberg e Liber Liber; le schede vengono salvate nel bucket privato Supabase insieme al link alla fonte. Liber Liber viene incluso solo quando la pagina dell'opera dichiara una licenza Creative Commons o CC0 e offre un PDF. I PDF passano dall'endpoint `/api/liberliber` (massimo 4 MB); Gutenberg passa da `/api/gutenberg` per evitare blocchi CORS e applica lo stesso limite. Entrambi gli endpoint non richiedono chiavi e sono gestiti da Vite in locale o da funzioni serverless su Vercel. “Tutti i cataloghi” include anche metadati e anteprime da cui il testo potrebbe non essere scaricabile gratuitamente.
