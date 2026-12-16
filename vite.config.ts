import type { UserConfig, ConfigEnv } from 'vite'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
//https://github.com/element-plus/unplugin-element-plus/blob/HEAD/README.zh-CN.md
// import * as ElementPlus from 'unplugin-element-plus/vite'
// import { default as ElementPlusPlugin } from 'unplugin-element-plus/vite'
import ElementPlus from 'unplugin-element-plus/vite'
export default defineConfig(({ command, mode }: ConfigEnv): UserConfig => {
  // const env = loadEnv(mode, process.cwd(), '')
  console.log(command, mode)
  return {
    envDir: 'config/public',
    optimizeDeps: {
      include: [
        'quickjs-emscripten-core',
        '@jitl/quickjs-singlefile-browser-release-sync',
        'fflate',
        'xlsx',
      ],
    },
    plugins: [
      vue(),
      AutoImport({
        dts: false,
        resolvers: [ElementPlusResolver()],
      }),
      Components({
        dts: false,
        resolvers: [ElementPlusResolver()],
      }),

      ElementPlus({
        // useSource: true
      }),
    ],
    publicDir: 'public',
    base: './',
    server: {
      host: '127.0.0.1',
      port: 8112,
      open: false,
      strictPort: false,
      // proxy: {}
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
        components: resolve(__dirname, './src/components'),
        api: resolve(__dirname, './src/api'),
      },
    },
    css: {
      // css预处理器
      preprocessorOptions: {
        scss: {
          // charset: false,
          additionalData: `@use "./src/assets/css/variable.scss" as *;`,
        },
      },
    },
    worker: { format: 'es' },
    build: {
      outDir: 'dist',
    },
  }
})
