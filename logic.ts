import { validPlan, route } from './journey'
import type { Player, Room } from './types'
import { areas, missions } from './data'
export function readStore<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function loadSolo() {
  const p = readStore<Player | null>('solo', null)
  if (
    !p ||
    typeof p.name !== 'string' ||
    !Number.isInteger(p.step) ||
    p.step < 0 ||
    (p.plan && !validPlan(p.plan)) ||
    p.step >
      (p.plan
        ? route({ plan: p.plan, levels: [] }).total
        : p.secondHalf
          ? missions.length - 15
          : missions.length) ||
    !Number.isInteger(p.pet) ||
    p.pet < 0 ||
    p.pet > 7
  )
    return null
  return p
}
export function clock(r: Pick<Room, 'left' | 'end'>, n: number): number {
  return r.end ? Math.max(0, Math.ceil((r.end - n) / 1000)) : r.left || 0
}
export function toggleRun(
  r: Partial<Room> & { status: string },
  now: number,
): Partial<Room> & Pick<Room, 'status'> {
  const left = clock(r, now)
  if (r.status === 'run') return { status: 'pause', left, end: 0, timed: !!r.end }
  if (r.status === 'intro')
    return { status: 'run', left: 0, end: r.minutes ? now + r.minutes * 60000 : 0 }
  return { status: 'run', left: 0, end: left || r.timed ? now + left * 1000 : 0 }
}
export function formatTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
export function validRoom(value: unknown): value is Room {
  const room = value as Room
  return (
    !!room &&
    (!room.plan || validPlan(room.plan)) &&
    Array.isArray(room.levels) &&
    room.levels.length > 0 &&
    room.levels.length <= areas.length &&
    new Set(room.levels).size === room.levels.length &&
    Array.from(room.levels).every((i) => Number.isInteger(i) && i >= 0 && i < areas.length) &&
    typeof room.title === 'string' &&
    room.title.length > 0 &&
    room.title.length <= 32 &&
    typeof room.locked === 'boolean' &&
    (room.message === undefined ||
      (typeof room.message === 'string' && room.message.length <= 60)) &&
    (room.minutes === undefined ||
      (Number.isInteger(room.minutes) && room.minutes >= 0 && room.minutes <= 60)) &&
    (room.easy === undefined || typeof room.easy === 'boolean') &&
    [room.start, room.left, room.end].every(
      (v) => v === undefined || (Number.isSafeInteger(v) && v >= 0),
    ) &&
    (room.players === undefined || (typeof room.players === 'object' && room.players !== null)) &&
    typeof room.owner === 'string' &&
    ['wait', 'intro', 'run', 'pause', 'end'].includes(room.status) &&
    Number.isInteger(room.groups) &&
    room.groups >= 0 &&
    room.groups <= 8 &&
    Object.values(room.players ?? {}).every(
      (player) =>
        player &&
        typeof player.name === 'string' &&
        Number.isInteger(player.step) &&
        player.step >= 0 &&
        player.step <= (room.plan ? route(room).total : missions.length) &&
        Number.isInteger(player.pet) &&
        player.pet >= 0 &&
        player.pet < 8,
    )
  )
}
export const introDuration = 21000
export function introSlide(start: number, now: number) {
  return Math.min(3, Math.max(0, Math.floor((now - start + introDuration) / 5000)))
}
export function defaultTeam(id: string, groups: number) {
  let hash = 0
  for (const ch of id) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0
  return groups ? 1 + (hash % groups) : 0
}
export function resetProgress(id: string) {
  const path = 'players/' + id + '/'
  return {
    ...Object.fromEntries(
      ['event', 'round', 'wins', 'rewards', 'buddy', 'outfit', 'prize'].map((field) => [
        path + field,
        null,
      ]),
    ),
    [path + 'step']: 0,
    [path + 'found']: null,
    [path + 'vote']: null,
    [path + 'x']: null,
    [path + 'y']: null,
  }
}
export function recentRoom() {
  try {
    return localStorage.getItem('lastRoom') ?? ''
  } catch {
    return ''
  }
}
export function forgetRoom(code: string) {
  try {
    if (recentRoom() === code) localStorage.removeItem('lastRoom')
  } catch {
    /* Storage may be disabled. */
  }
}
