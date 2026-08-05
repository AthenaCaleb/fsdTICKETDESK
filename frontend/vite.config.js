import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// NOTE (student-start branch): ports deliberately differ from the
// trainer-reference build (5173/4173) so the trainer can run both
// versions side by side during class.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
  },
  preview: {
    port: 4174,
  },
});
