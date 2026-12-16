import { shallowRef, ref, watch } from 'vue'
import { defineStore } from 'pinia'
export const useSettingStore = defineStore('setting', () => {
  const volatile = shallowRef(false)
  function read<T extends Record<string, boolean>>(key: string, defaults: T): T {
    const value = { ...defaults }
    try {
      const parsed = JSON.parse(localStorage.getItem('loftv-' + key) || '{}')
      for (const name in defaults) if (typeof parsed?.[name] === 'boolean') value[name] = parsed[name]
    } catch {
      volatile.value = true
    }
    return value
  }
  function save(key: string, value: unknown) {
    try {
      localStorage.setItem('loftv-' + key, JSON.stringify(value))
    } catch {
      volatile.value = true
    }
  }
  const isScale = shallowRef<boolean>(read('settingData', { isScale: false }).isScale)
  const indexConfig = ref<{ leftBottomSwiper: boolean; rightBottomSwiper: boolean }>(
    read('indexConfig', { leftBottomSwiper: true, rightBottomSwiper: true }),
  )
  watch(isScale, (value) => save('settingData', { isScale: value }))
  watch(indexConfig, (value) => save('indexConfig', value), { deep: true })
  return { isScale, indexConfig, volatile }
})
