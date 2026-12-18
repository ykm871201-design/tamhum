export type Mode = 'basic' | 'quest' | 'full' | 'minigame' | 'battle' | 'delivery' | 'custom'
export type Plan = {
  version: 2
  mode: Mode
  order: number[]
  total: number
  battles: number
  deliveries: number
  minigames?: number
  seed: number
}
export interface Player {
  name: string
  pet: number
  step: number
  online?: boolean
  found?: Record<string, boolean>
  vote?: number
  x?: number
  y?: number
  plan?: Plan // solo only
  event?: number
  round?: number
  wins?: Record<string, boolean>
  rewards?: Record<string, boolean>
  buddy?: number
  outfit?: number
  prize?: number
  intro?: boolean
  secondHalf?: boolean
  easy?: boolean
}
export interface Options {
  plan?: Plan
  title: string
  minutes: number
  groups: number
  easy: boolean
  levels: number[]
}
export interface Room extends Omit<Options, 'minutes' | 'easy'> {
  minutes?: number
  easy?: boolean
  owner: string
  status: 'intro' | 'wait' | 'pause' | 'run' | 'end'
  locked: boolean
  start?: number
  end?: number
  left?: number
  timed?: boolean
  mute?: boolean
  message?: string
  hint?: number
  question?: number
  teams?: Record<string, number>
  blocked?: Record<string, boolean>
  players?: Record<string, Player>
}
export type GameRoom = Pick<Room, 'levels' | 'status' | 'easy'> & Partial<Room>
export type PlayerPatch = Partial<Player> & Partial<Record<`found/${number}`, true>>
export type Save = (patch: PlayerPatch) => Promise<boolean>
