import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signInAnonymously } from 'firebase/auth'
import { getDatabase, ref, onValue, update, set, get, onDisconnect } from 'firebase/database'
const config = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG || 'null')
export const live = !!config
const app = config && initializeApp(config),
  auth = app && getAuth(app),
  db = app && getDatabase(app)
export async function login(teacher) {
  if (!live) return (sessionStorage.demoId ||= crypto.randomUUID())
  await auth.authStateReady()
  if (teacher && (!auth.currentUser || auth.currentUser.isAnonymous))
    await signInWithPopup(auth, new GoogleAuthProvider())
  if (!auth.currentUser) await signInAnonymously(auth)
  if (!teacher && !auth.currentUser.isAnonymous) throw Error('Use a separate student profile')
  return auth.currentUser.uid
}
function local(code) {
  return JSON.parse(localStorage['room' + code] || 'null')
}
export async function read(code) {
  return live ? (await get(ref(db, 'rooms/' + code))).val() : local(code)
}
// Before admission a student may read only their own player record.
export async function joinRoom(code: string, uid: string, name: string, pet: number) {
  const path = 'players/' + uid
  const demo = live ? null : local(code)
  if (!live && (!demo || demo.owner === uid || demo.blocked?.[uid])) throw Error('Room unavailable')
  const player = live
    ? (await get(ref(db, 'rooms/' + code + '/' + path))).val()
    : demo.players?.[uid]
  if (player) return write(code, path, { online: true })
  if (!name || demo?.locked) throw Error('Admission denied')
  return write(code, path, { name, pet, step: 0, online: true }, true)
}
export async function write(code, path, data, replace = false) {
  if (live)
    return (replace ? set : update)(ref(db, 'rooms/' + code + (path ? '/' + path : '')), data)
  const obj = local(code)
  if (!obj && !(replace && !path)) throw Error('Room closed')
  const result = replace && !path ? data : obj
  if (path || !replace) {
    const changes = replace
      ? [[path, data]]
      : Object.entries(data).map(([field, value]) => [path ? path + '/' + field : field, value])
    for (const [key, value] of changes) {
      const bits = String(key).split('/'),
        field = bits.pop()
      let node = result
      for (const bit of bits) node = node[bit] ??= {}
      if (value === null) delete node[field]
      else node[field] = value
    }
  }
  if (result === null) localStorage.removeItem('room' + code)
  else localStorage.setItem('room' + code, JSON.stringify(result))
  window.dispatchEvent(new StorageEvent('storage', { key: 'room' + code }))
}
export function watch(code, id, teacher, fn, fail) {
  if (!live) {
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
    stop()
    off()
  }
}
