import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], resolve: { alias: { 'lucide-react': new URL('./node_modules/lucide-react/dist/esm/lucide-react.mjs', import.meta.url).pathname } } });
