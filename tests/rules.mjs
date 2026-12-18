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
  const plan = {
    version: 2,
    mode: 'quest',
    total: 32,
    order: [0, 10, 1, 11, 2, 12, 3, 13, 4, 14],
    battles: 3,
    deliveries: 3,
    seed: 4000000000,
  }
  await update(hostRoom, { plan, levels: [0, 1, 2, 3, 4] })
  await denied(update(student, { 'plan/seed': 42 }))
  await denied(update(student, { 'players/other/step': 1 }))
  await denied(update(participant, { step: 4 }))
  await denied(update(participant, { buddy: 3 }))
  await denied(update(participant, { 'rewards/admin': true }))
  await denied(update(hostRoom, { 'plan/battles': 7 }))
  for (let step = 1; step <= 32; step++) {
    const result = await runTransaction(
      participant,
      (prev) =>
        prev?.step === step - 1
          ? {
              ...prev,
              step,
              event: step === 32 ? -1 : 10,
              round: step % 5,
              wins: { ...prev.wins, ['s' + (step - 1)]: true },
              buddy: 0,
              outfit: 1,
              prize: 10,
              rewards: { pet0: true, gear1: true, event10: true },
              found: { 1: true },
            }
          : undefined,
      { applyLocally: false },
    )
    assert.equal(result.committed, true)
  }
  await update(participant, { prize: -1 })
  await denied(update(participant, { step: 33 }))
  await update(hostRoom, { status: 'pause' })
  await denied(update(participant, { step: 33 }))
  await update(hostRoom, { status: 'run', 'players/student/step': 3 })
  stop()
  await update(hostRoom, { 'blocked/student': true, 'players/student': null })
  await denied(set(participant, player))
  await update(hostRoom, { locked: false, status: 'wait' })
  const participants = Array.from({ length: 30 }, (_, i) => session('p' + i))
  await Promise.all(
    participants.map((s, i) => set(child(s, 'players/p' + i), { ...player, name: '별' + i })),
  )
  await update(hostRoom, { status: 'run', locked: true })
  await Promise.all(
    participants.map(async (s, i) => {
      const own = child(s, 'players/p' + i)
      const unwatch = onValue(s, () => {})
      await get(s)
      const result = await runTransaction(
        own,
        (p) =>
          p?.step === 0 ? { ...p, step: 1, event: 0, round: 1, wins: { s0: true } } : undefined,
        { applyLocally: false },
      )
      assert.equal(result.committed, true)
      unwatch()
    }),
  )
  const snapshot = await get(child(hostRoom, 'players'))
  assert.equal(snapshot.size, 30)
  await denied(update(participants[0], { 'players/p1/step': 2 }))
  console.log('30 concurrent local students joined and progressed')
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
