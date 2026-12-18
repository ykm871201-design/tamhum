export interface Player {
  name: string
  pet: number
  step: number
  online?: boolean
  found?: Record<string, boolean>
  vote?: number
  x?: number
  y?: number
  intro?: boolean
  secondHalf?: boolean
  easy?: boolean
}
export interface Options {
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
