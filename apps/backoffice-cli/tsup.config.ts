import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/main.ts'],
  format: ['cjs'],
  platform: 'node',
  target: 'node22',
  clean: true,
  splitting: false,
  sourcemap: false,
  dts: false,
  outDir: 'build',
  // The installed package must work without the repository, so it carries every dependency.
  noExternal: [/.*/],
  banner: { js: '#!/usr/bin/env node' },
})
