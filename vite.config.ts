import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Se sirve en https://resuacode.es/respardy/ (GitHub Pages, project site)
export default defineConfig({
  base: '/respardy/',
  plugins: [react()],
  test: {
    projects: [
      {
        // Dominio puro: entorno node, sin DOM (constitución, principio III)
        extends: true,
        test: {
          name: 'domain',
          environment: 'node',
          include: ['src/domain/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'ui',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
          exclude: ['**/node_modules/**', 'src/domain/**'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/test/**',
        'src/domain/__fixtures__/**',
        'src/domain/index.ts',
        '**/*.test.{ts,tsx}',
      ],
      thresholds: {
        'src/domain/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
      },
    },
  },
})
