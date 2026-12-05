import path from 'node:path'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  fmt: {
    semi: false,
    singleQuote: true,
    printWidth: 200,
    ignorePatterns: [
      '**/*.md',
      '**/*.mdx',
      '**/*.json',
      '**/*.jsonc',
      '**/*.toml',
      '**/*.yaml',
      '**/*.yml',
      '**/*.html',
      'pnpm-lock.yaml',
      'vendor/**',
      'src/i18n/generated/**',
      'public/preview-images/**',
    ],
  },
  lint: {
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ['vendor/**', 'src/i18n/generated/**', 'public/preview-images/**'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    // Memory bound: cap the worker count and give every worker a V8 heap ceiling, so a leaking test file fails with an OOM
    // instead of exhausting the machine.
    maxWorkers: 4,
    execArgv: ['--max-old-space-size=4096'],
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
