import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { configDefaults, defineConfig } from 'vitest/config'
import { offlinePlugin } from './scripts/offlinePlugin.ts'
import { imageVariantsPlugin } from './scripts/imageVariantsPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), imageVariantsPlugin(), offlinePlugin()],
  optimizeDeps: {
    entries: ['index.html', 'tests/fixtures/*.html'],
  },
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/android/**', '**/tmp/**', '**/output/**', '**/target/**'],
    },
  },
  build: {
    // Raster pictures stay separate files: inlined as base64 they bloat and
    // delay the JS chunks that list them (the country flags added ~100 KB), and
    // they cannot use the size variants. Small SVG icons still inline.
    assetsInlineLimit: (filePath) =>
      /\.(webp|png|jpe?g|gif|avif)$/i.test(filePath) ? false : undefined,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react(?:-dom|-router(?:-dom)?)?|scheduler)[\\/]/,
            },
            {
              name: 'vendor-three',
              test: /node_modules[\\/]three[\\/]/,
            },
            {
              name: 'vendor-validation',
              test: /node_modules[\\/]zod[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    maxWorkers: 2,
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup/vitest.setup.ts',
    include: [
      'tests/unit/**/*.test.{ts,tsx}',
      'tests/component/**/*.test.{ts,tsx}',
    ],
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
  },
})
