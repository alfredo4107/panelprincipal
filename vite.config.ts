import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'disable-mock-auth',
      transform(code, id) {
        if (id.endsWith('/src/api.ts')) {
          return code.replace('export const MOCK = true;', 'export const MOCK = false;');
        }
        return null;
      },
    },
  ],
});
