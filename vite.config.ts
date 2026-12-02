import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import chatHandler from './api/chat';
import gutenbergHandler from './api/gutenberg';
import liberliberHandler from './api/liberliber';
import moviesHandler from './api/movies';
import artHandler from './api/art';
import musicHandler from './api/music';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  if (env.TMDB_API_KEY) process.env.TMDB_API_KEY = env.TMDB_API_KEY;
  if (env.EUROPEANA_API_KEY) process.env.EUROPEANA_API_KEY = env.EUROPEANA_API_KEY;

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'chat-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/chat', (request, response, next) => {
            chatHandler(request, response).catch(next);
          });
        },
      },
      {
        name: 'gutenberg-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/gutenberg', (request, response, next) => {
            gutenbergHandler(request, response).catch(next);
          });
        },
      },
      {
        name: 'liberliber-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/liberliber', (request, response, next) => {
            liberliberHandler(request, response).catch(next);
          });
        },
      },
      {
        name: 'movies-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/movies', (request, response, next) => {
            moviesHandler(request, response).catch(next);
          });
        },
      },
      {
        name: 'art-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/art', (request, response, next) => {
            artHandler(request, response).catch(next);
          });
        },
      },
      {
        name: 'music-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/music', (request, response, next) => {
            musicHandler(request, response).catch(next);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
