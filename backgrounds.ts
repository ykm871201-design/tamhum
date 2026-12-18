import forestRiverUrl from './assets/bg/forest-river.webp?url'
import forestUrl from './assets/bg/forest.webp?url'
import mountainUrl from './assets/bg/mountain.webp?url'
import beachUrl from './assets/bg/beach.webp?url'
import islandUrl from './assets/bg/island.webp?url'
import caveUrl from './assets/bg/cave.webp?url'
import orchardUrl from './assets/bg/orchard.webp?url'
import villageUrl from './assets/bg/village.webp?url'
import observatoryUrl from './assets/bg/observatory.webp?url'

export type BgKey =
  | 'forest-river'
  | 'forest'
  | 'mountain'
  | 'beach'
  | 'island'
  | 'cave'
  | 'orchard'
  | 'village'
  | 'observatory'

const urls: Record<BgKey, string> = {
  'forest-river': forestRiverUrl,
  forest: forestUrl,
  mountain: mountainUrl,
  beach: beachUrl,
  island: islandUrl,
  cave: caveUrl,
  orchard: orchardUrl,
  village: villageUrl,
  observatory: observatoryUrl,
}

const cache = new Map<BgKey, HTMLImageElement>()
const waiters = new Map<BgKey, Set<() => void>>()
const failures = new Map<BgKey, number>()
const MAX_RETRIES = 3

export function getBgImage(key: BgKey, onLoad?: () => void): HTMLImageElement | null {
  let img = cache.get(key)
  if (!img) {
    if ((failures.get(key) ?? 0) >= MAX_RETRIES) return null
    img = new Image()
    img.decoding = 'async'
    const set = new Set<() => void>()
    waiters.set(key, set)
    img.onload = () => {
      failures.delete(key)
      const listeners = waiters.get(key)
      waiters.delete(key)
      listeners?.forEach((fn) => fn())
    }
    img.onerror = () => {
      cache.delete(key)
      waiters.delete(key)
      failures.set(key, (failures.get(key) ?? 0) + 1)
    }
    img.src = urls[key]
    cache.set(key, img)
  }
  if (img.complete && img.naturalWidth > 0) return img
  if (onLoad) waiters.get(key)?.add(onLoad)
  return null
}

export function preloadBg(key: BgKey | null) {
  if (key) getBgImage(key)
}

const areaMap: Partial<Record<number, BgKey>> = {
  0: 'forest',
  1: 'mountain',
  2: 'beach',
  3: 'island',
  4: 'cave',
  5: 'orchard',
  6: 'village',
  8: 'observatory',
}

export function sceneBgKey(m: number, home: boolean): BgKey | null {
  if (home) return 'forest'
  if (m === 0) return 'forest-river'
  return areaMap[Math.floor(m / 3)] ?? null
}

export function encounterBgKey(id: number): BgKey | null {
  if (id === 10) return 'forest'
  if (id === 12) return 'beach'
  if (id === 14) return 'observatory'
  return null
}

const miniBgMap: Partial<Record<number, BgKey>> = {
  15: 'forest',
  16: 'mountain',
  17: 'beach',
  18: 'island',
  19: 'cave',
  20: 'orchard',
  21: 'village',
  23: 'observatory',
  24: 'observatory',
}

export function miniGameBgKey(id: number): BgKey | null {
  return miniBgMap[id] ?? null
}
