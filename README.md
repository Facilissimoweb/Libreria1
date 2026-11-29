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
   - `GEMINI_API_KEY` oppure le chiavi indicate nel file
3. Run the app:
   `npm run dev`

## Configurazione Supabase

Nel progetto Supabase, apri SQL Editor e esegui [SUPABASE_CONSOLIDATED.sql](SUPABASE_CONSOLIDATED.sql).
Lo script crea o aggiorna profili, libri, letture, note, segnalibri e il bucket privato `library-files`.

## Importazione dei testi

La ricerca può importare testi integrali da Wikisource e Project Gutenberg nella libreria privata Supabase, conservando il link alla fonte. Gutenberg passa dall'endpoint `/api/gutenberg` per evitare i blocchi CORS e non richiede chiavi; in locale è gestito da Vite, mentre su Vercel viene eseguito come funzione serverless. Per il limite di risposta della funzione, i testi Gutenberg oltre 4 MB non sono importabili da lì.
