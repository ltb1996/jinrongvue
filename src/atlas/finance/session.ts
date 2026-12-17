import { computed, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { apply, samples } from './data'
import type { Snapshot } from './schema'

// Keep a single set of sample values across the three routes in this document.
export const useFinanceSession = defineStore('finance-session', () => {
  const base = samples()
  const snapshot = shallowRef<Snapshot | null>(null)
  const panels = computed(() => apply(base, snapshot.value))
  return { snapshot, panels }
})
