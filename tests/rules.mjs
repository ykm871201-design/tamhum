// Run against a dedicated local Realtime Database emulator only.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  child,
  connectDatabaseEmulator,
  getDatabase,
  get,
  ref,
  set,
  update,
  runTransaction,
  onValue,
} from 'firebase/database'

const host = '127.0.0.1',
  port = 9197,
  projectId = 'demo-tamhum'
const settings = 'http://' + host + ':' + port + '/.settings/rules.json?ns=' + projectId
const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8')
const response = await fetch(settings, {
  method: 'PUT',
  headers: { Authorization: 'Bearer owner' },
  body: rules,
  redirect: 'error',
})
assert.equal(response.status, 200, await response.text())
const apps = []
function session(sub, provider = 'anonymous') {
  const app = initializeApp(
    { projectId, databaseURL: 'https://' + projectId + '.firebaseio.com' },
    sub,
  )
  apps.push(app)
  const db = getDatabase(app)
  connectDatabaseEmulator(db, host, port, {
    mockUserToken: { sub, firebase: { sign_in_provider: provider } },
  })
  return ref(db, 'rooms/123456')
}

const hostRoom = session('teacher', 'google.com'),
  student = session('student'),
  other = session('other')
const participant = child(student, 'players/student')
const room = {
  owner: 'teacher',
  title: '교실',
  status: 'wait',
  groups: 3,
  levels: [0, 1, 5, 9],
  minutes: 40,
  easy: true,
  locked: false,
}
const player = { name: '단풍', step: 0, pet: 1 }
const denied = (promise) => assert.rejects(promise, /permission.denied/i)
try {
  await denied(set(child(hostRoom.root, 'rooms/abc'), room))
  await denied(set(student, { ...room, owner: 'student' }))
  await denied(set(hostRoom, { ...room, locked: null }))
  await set(hostRoom, room)
  const stopHost = onValue(hostRoom, () => {})
  for (const change of [
    { extra: 1 },
    { owner: 'other' },
    { locked: null },
    { title: '가'.repeat(33) },
    { status: 'invalid' },
    { message: '가'.repeat(61) },
    { groups: 9 },
    { levels: [10] },
  ]) {
    await denied(update(hostRoom, change))
  }
  await denied(get(student))
  await set(participant, player)
  await get(student)
  await update(hostRoom, { locked: true, status: 'intro', start: Date.now() + 21000 })
  await denied(set(child(other, 'players/other'), player))
  await denied(update(student, { status: 'run' }))
  await denied(update(participant, { step: 0.5 }))
  await denied(update(participant, { 'found/65': true }))
  await update(hostRoom, { status: 'run', end: Date.now() + 60000 })
  await update(participant, { 'found/64': true, vote: 64, online: true })
  const stop = onValue(student, () => {})
  await get(student)
  const advance = await runTransaction(
    child(participant, 'step'),
    (n) => (n === 0 ? 1 : undefined),
    { applyLocally: false },
  )
  assert.equal(advance.committed, true)
  await update(hostRoom, {
    'players/student/step': 0,
    'players/student/found': null,
    'players/student/vote': null,
    timed: false,
  })
  const reset = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Reset not received')), 4000)
    const off = onValue(
      participant,
      (snapshot) => {
        if (snapshot.val()?.step === 0) {
          clearTimeout(timer)
          resolve(snapshot.val())
          queueMicrotask(() => off())
        }
      },
      reject,
    )
  })
  assert.deepEqual(reset, { ...player, online: true })
  stop()
  await update(hostRoom, { 'blocked/student': true, 'players/student': null })
  await denied(set(participant, player))
  const del = await runTransaction(
    hostRoom,
    (current) => (current?.owner === 'teacher' ? null : undefined),
    { applyLocally: false },
  )
  stopHost()
  assert.equal(del.committed, true)
  console.log('RTDB rules and transactions passed')
} finally {
  await Promise.all(apps.map((app) => deleteApp(app)))
}
