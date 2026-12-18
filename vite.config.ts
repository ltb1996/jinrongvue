import { readFileSync, realpathSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Mock.js 1.1.0 reads literal arguments like @integer(0, 1000). Only JSON literals
// are needed by the course. Keep the library's string fallback for other syntax.
const mockPath = /[\\\/]mockjs[\\\/]dist[\\\/]mock\.js$/
function literalArguments(file: string) {
  const original = readFileSync(file, 'utf8')
  const safe = original.replace(/params = eval\([^\r\n]+/, "params = JSON.parse('[' + params + ']')")
  if (safe === original) throw Error('Review the Mock.js placeholder parser after upgrading')
  return safe
}
const notices = [
  'vue/LICENSE',
  'three/LICENSE',
  'pinia/LICENSE',
  'vue-router/LICENSE',
  'dayjs/LICENSE',
  'mockjs/LICENSE',
  'axios/LICENSE',
  'echarts/LICENSE',
  'echarts/NOTICE',
  'echarts/licenses/LICENSE-d3',
  'zrender/LICENSE',
  'tslib/LICENSE.txt',
  'tslib/CopyrightNotice.txt',
  'xlsx/LICENSE',
  'fflate/LICENSE',
  'quickjs-emscripten-core/LICENSE',
  '@jitl/quickjs-singlefile-browser-release-sync/LICENSE',
]

function license(path: string) {
  const root = resolve(__dirname, 'node_modules')
  // pnpm keeps ECharts' dependencies next to its real package directory.
  const pathInTree = resolve(realpathSync(resolve(root, 'echarts')), '..', path)
  const nested = /^(tslib|zrender)\//.test(path)
  return readFileSync(nested && existsSync(pathInTree) ? pathInTree : resolve(root, path), 'utf8')
}
export default defineConfig({
  envDir: 'config/public',
  base: './',
  plugins: [
    vue(),
    {
      name: 'usy-mock-literals',
      enforce: 'pre',
      load(id) {
        if (mockPath.test(id)) return literalArguments(id)
      },
    },
    {
      name: 'usy-notices',
      apply: 'build',
      generateBundle() {
        const source = notices.map((path) => path + '\n\n' + license(path)).join('\n\n')
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD-PARTY-NOTICES.txt',
          source: 'USY uses Mock.js with JSON-only placeholder arguments.\n\n' + source,
        })
      },
    },
  ],
  optimizeDeps: {
    esbuildOptions: {
      plugins: [
        {
          name: 'usy-mock-literals',
          setup(build) {
            build.onLoad({ filter: mockPath }, (args) => ({
              contents: literalArguments(args.path),
              loader: 'js',
            }))
          },
        },
      ],
    },
    include: ['quickjs-emscripten-core', '@jitl/quickjs-singlefile-browser-release-sync', 'fflate', 'xlsx'],
  },
  server: { host: '127.0.0.1', port: 8112 },
  preview: { host: '127.0.0.1' },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      components: resolve(__dirname, 'src/components'),
      api: resolve(__dirname, 'src/api'),
    },
  },
  worker: { format: 'es' },
  build: {
    outDir: 'dist',
    rollupOptions: { input: ['index.html', 'exhibit.html'] },
  },
})
