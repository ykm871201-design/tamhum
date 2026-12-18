import type { PlayerPatch, Player } from './types'
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  signOut,
} from 'firebase/auth'
import {
  getDatabase,
  ref,
  onValue,
  update,
  set,
  get,
  onDisconnect,
  runTransaction,
} from 'firebase/database'
import { validRoom, forgetRoom, recentRoom } from './logic'
const raw = import.meta.env.VITE_FIREBASE_CONFIG
function connect() {
  if (!raw) return null
  try {
    const config = JSON.parse(raw)
    if (!config?.apiKey || !config.projectId || !config.databaseURL || !config.authDomain)
      return null
    const app = initializeApp(config)
    return { auth: getAuth(app), db: getDatabase(app) }
  } catch {
    return null
  }
}
const client = connect()
export const live = !!client
export const configError = !!raw && raw.trim() !== 'null' && !live
let offset = 0
export function getServerNow() {
  return Date.now() + offset
}
export async function logout() {
  if (client) await signOut(client.auth)
  forgetRoom(recentRoom())
}
function randomId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
export async function login(teacher: boolean) {
  if (configError) throw Error('Invalid configuration')
  if (!client) return (sessionStorage.demoId ||= randomId())
  const { auth } = client
  await auth.authStateReady()
  if (teacher && (!auth.currentUser || auth.currentUser.isAnonymous))
    await signInWithPopup(auth, new GoogleAuthProvider())
  if (!auth.currentUser) await signInAnonymously(auth)
  if (!auth.currentUser) throw Error('Login failed')
  if (!teacher && !auth.currentUser.isAnonymous) throw Error('Use a separate student profile')
  return auth.currentUser.uid
}
function local(code: string) {
  try {
    const room: unknown = JSON.parse(localStorage.getItem('room' + code) ?? 'null')
    if (room === null || validRoom(room)) return room
  } catch {
    /* Never replace corrupt data with an empty room. */
  }
  throw Error('Invalid demo room')
}
export async function read(code: string): Promise<unknown> {
  return client ? (await get(ref(client.db, 'rooms/' + code))).val() : local(code)
}
// Before admission a student may read only their own player record.
export async function joinRoom(code: string, uid: string, name: string, pet: number) {
  const path = 'players/' + uid
  const demo = live ? null : local(code)
  if (!live && (!demo || demo.owner === uid || demo.blocked?.[uid])) throw Error('Room unavailable')
  const player = client
    ? (await get(ref(client.db, 'rooms/' + code + '/' + path))).val()
    : demo?.players?.[uid]
  if (player) return write(code, path, { online: true })
  if (!name || demo?.locked) throw Error('Admission denied')
  return write(code, path, { name, pet, step: 0, online: true }, true)
}
export async function write(
  code: string,
  path: string,
  data: Record<string, unknown> | null,
  replace = false,
) {
  if (client) {
    const target = ref(client.db, 'rooms/' + code + (path ? '/' + path : ''))
    if (replace) return set(target, data)
    if (!data) throw Error('Missing update')
    return update(target, data)
  }
  const obj = local(code)
  if (path.startsWith('players/') && !replace && !obj?.players?.[path.split('/')[1]])
    throw Error('Participant removed')
  if (!obj && !(replace && !path)) throw Error('Room closed')
  const result: Record<string, unknown> | null = replace && !path ? data : obj && { ...obj }
  if (path || !replace) {
    if (!result || !data) throw Error('Invalid update')
    const changes: [string, unknown][] = replace
      ? [[path, data]]
      : Object.entries(data).map(([field, value]) => [path ? path + '/' + field : field, value])
    for (const [key, value] of changes) {
      const bits = String(key).split('/'),
        field = bits.pop()!
      let node = result
      for (const bit of bits) {
        if (['__proto__', 'constructor', 'prototype'].includes(bit)) throw Error('Invalid path')
        const child = (node[bit] ??= {})
        if (typeof child !== 'object' || child === null) throw Error('Invalid path')
        node = child as Record<string, unknown>
      }
      if (value === null) delete node[field]
      else node[field] = value
    }
  }
  if (result === null) localStorage.removeItem('room' + code)
  else localStorage.setItem('room' + code, JSON.stringify(result))
  window.dispatchEvent(new StorageEvent('storage', { key: 'room' + code }))
}
export function watch(
  code: string,
  id: string,
  teacher: boolean,
  fn: (room: unknown) => void,
  fail: () => void,
) {
  if (!client) {
    let f = (e?: StorageEvent) => {
      if (!e?.key || e.key === 'room' + code) {
        try {
          fn(local(code))
        } catch {
          fail()
        }
      }
    }
    window.addEventListener('storage', f)
    f()
    return () => window.removeEventListener('storage', f)
  }
  const { db } = client
  const stopOffset = onValue(ref(db, '.info/serverTimeOffset'), (s) => {
    offset = Number(s.val()) || 0
  })
  let stop = onValue(
    ref(db, 'rooms/' + code),
    (s) => fn(s.val()),
    (err) => {
      if ('code' in err && err.code === 'PERMISSION_DENIED') fn(null)
      else fail()
    },
  )
  let off = teacher
    ? () => {}
    : onValue(ref(db, '.info/connected'), async (s) => {
        if (s.val()) {
          let p = ref(db, 'rooms/' + code + '/players/' + id + '/online')
          try {
            await onDisconnect(p).set(false)
            await set(p, true)
          } catch {
            fail()
          }
        }
      })
  return () => {
    stopOffset()
    stop()
    off()
  }
}
export async function advance(code: string, id: string, patch: PlayerPatch) {
  const playerPath = 'players/' + id
  function next(current: Player | null) {
    if (!current || current.step + 1 !== patch.step) return
    const result = { ...current, ...patch }
    if (patch.found) result.found = { ...current.found, ...patch.found }
    if (patch.wins) result.wins = { ...current.wins, ...patch.wins }
    if (patch.rewards) result.rewards = { ...current.rewards, ...patch.rewards }
    return result
  }
  if (!client) {
    const room = local(code)
    if (!room || room.status !== 'run') return false
    const player = next(room.players?.[id] ?? null)
    if (!player) return false
    await write(code, playerPath, player, true)
    return true
  }
  // Commit the step, collection and unlocks together after checking the last step.
  const result = await runTransaction(ref(client.db, 'rooms/' + code + '/' + playerPath), next, {
    applyLocally: false,
  })
  return result.committed
}
export async function removeRoom(code: string, owner: string) {
  if (!client) return write(code, '', null, true)
  const result = await runTransaction(
    ref(client.db, 'rooms/' + code),
    (current) => (current?.owner === owner ? null : undefined),
    { applyLocally: false },
  )
  if (!result.committed) throw Error('Room changed')
}
