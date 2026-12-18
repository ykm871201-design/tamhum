import { areas, missions } from './data'
export function readStore(key: string, fallback: any) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
export function loadSolo() {
  const p = readStore('solo', null)
  if (
    !p ||
    typeof p.name !== 'string' ||
    !Number.isInteger(p.step) ||
    p.step < 0 ||
    p.step > (p.secondHalf ? missions.length - 15 : missions.length) ||
    !Number.isInteger(p.pet) ||
    p.pet < 0 ||
    p.pet > 7
  )
    return null
  return p
}
export function clock(r, n: number): number {
  return r.end ? Math.max(0, Math.ceil((r.end - n) / 1000)) : r.left || 0
}
export function toggleRun(r, now: number) {
  const left = clock(r, now)
  if (r.status === 'run') return { status: 'pause', left, end: 0, timed: !!r.end }
  if (r.status === 'intro')
    return { status: 'run', left: 0, end: r.minutes ? now + r.minutes * 60000 : 0 }
  return { status: 'run', left: 0, end: left || r.timed ? now + left * 1000 : 0 }
}
export function formatTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
export function validRoom(room) {
  return (
    !!room &&
    Array.isArray(room.levels) &&
    room.levels.length > 0 &&
    room.levels.length <= areas.length &&
    new Set(room.levels).size === room.levels.length &&
    room.levels.every((i) => Number.isInteger(i) && i >= 0 && i < areas.length) &&
    typeof room.title === 'string' &&
    typeof room.owner === 'string' &&
    ['wait', 'intro', 'run', 'pause', 'end'].includes(room.status) &&
    Number.isInteger(room.groups) &&
    room.groups >= 0 &&
    room.groups <= 8 &&
    Object.values(room.players ?? {}).every(
      (player: any) =>
        player &&
        typeof player.name === 'string' &&
        Number.isInteger(player.step) &&
        player.step >= 0 &&
        player.step <= missions.length &&
        Number.isInteger(player.pet) &&
        player.pet >= 0 &&
        player.pet < 8,
    )
  )
}
