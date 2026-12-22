import { defineConfig } from 'vite';

// base relativo: funciona em https://madcataudiolab.github.io/MadCatPAWS/ e em localhost
export default defineConfig({
  base: './',
  build: { target: 'es2022', outDir: 'dist' },
});
