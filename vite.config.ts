import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

export default defineConfig({ test: { include: ['src/**/*.test.ts'] }, plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react()] });
