import { areas, missions, wordIds } from './data'
import type { Player, Plan, Mode, GameRoom } from './types'
export const stageNames = [
  ...areas,
  '말랑말랑 먹깨비',
  '산골 마을 택배',
  '먹물 대왕 문어',
  '비밀의 섬 긴급 배송',
  '안개 마법사와의 최종 결전',
  '기억의 석판 · 숲',
  '안개 글자 조립 · 산',
  '윤슬 낚시터',
  '낱말 분류소 · 자연',
  '가나다 책꽂이 · 기초',
  '낱말 분류소 · 물건',
  '안개 글자 조립 · 심화',
  '기억의 석판 · 눈꽃',
  '별똥별 잡기',
  '가나다 책꽂이 · 심화',
]
export const petsList = ['말랑말랑 먹깨비', '먹물 대왕 문어', '작은 안개 요정']
export const outfits = ['황금 택배 가방', '별빛 마법 지팡이', '황금사전 왕관', '탐험대 망토']
export const events = [10, 11, 12, 13]
export const minigameStages = [15, 16, 17, 18, 19, 20, 21, 22, 23, 24]
export const arcadeMinigames = [15, 16, 17, 18, 19]
export const gameModes: Record<Mode, string> = {
  basic: '기본 탐험',
  quest: '종합 모험',
  full: '미니게임 풀 모험',
  minigame: '미니게임 아케이드',
  battle: '몬스터 전투',
  delivery: '택배 배달',
  custom: '맞춤형',
}
export const isParcel = (id: number) => id === 11 || id === 13
export const isMiniGame = (id: number) => id >= 15 && id <= 24
export const kind = (id: number) =>
  id < 10
    ? '탐험'
    : id === 14
      ? '보스'
      : isMiniGame(id)
        ? '미니게임'
        : isParcel(id)
          ? '배달'
          : '전투'
export function makePlan(
  levels: number[],
  mode: Mode = 'quest',
  special = events,
  boss = true,
  battles = 3,
  deliveries = 3,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  minigames = 3,
): Plan {
  const order =
    mode === 'battle'
      ? [10, 12]
      : mode === 'delivery'
        ? [11, 13]
        : mode === 'minigame'
          ? [...arcadeMinigames]
          : mode === 'basic'
            ? [...levels]
            : mode === 'full'
              ? [
                  ...Array.from({ length: 10 }, (_, id) => id).flatMap((id) =>
                    levels.includes(id) ? [id, id + 15] : [],
                  ),
                  ...(boss && levels.length ? [14] : []),
                ]
              : [
                  ...Array.from({ length: 10 }, (_, id) => id).flatMap((id) => [
                    ...(levels.includes(id) ? [id] : []),
                    ...(id < 4 &&
                    special.includes(id + 10) &&
                    (levels.includes(id) || mode === 'custom')
                      ? [id + 10]
                      : []),
                    ...(special.includes(id + 15) && (levels.includes(id) || mode === 'custom')
                      ? [id + 15]
                      : []),
                  ]),
                  ...(boss && levels.length ? [14] : []),
                ]
  const hasMini = order.some(isMiniGame)
  const total = order.reduce(
    (sum, id) => sum + stageSize(id, { battles, deliveries, minigames }),
    0,
  )
  return {
    version: 2,
    order,
    mode,
    battles,
    deliveries,
    ...(hasMini ? { minigames } : {}),
    seed,
    total,
  }
}
function stageSize(id: number, plan?: Pick<Plan, 'battles' | 'deliveries' | 'minigames'>) {
  return id === 14
    ? 5
    : id < 10
      ? 3
      : isMiniGame(id)
        ? (plan?.minigames ?? 3)
        : isParcel(id)
          ? plan!.deliveries
          : plan!.battles
}
export function validPlan(plan: Plan) {
  return (
    plan?.version === 2 &&
    Object.hasOwn(gameModes, plan.mode) &&
    Number.isInteger(plan.seed) &&
    plan.seed >= 0 &&
    plan.seed <= 4294967295 &&
    [plan.battles, plan.deliveries].every((n) => Number.isInteger(n) && n >= 1 && n <= 6) &&
    (plan.minigames === undefined ||
      (Number.isInteger(plan.minigames) && plan.minigames >= 1 && plan.minigames <= 6)) &&
    Array.isArray(plan.order) &&
    plan.order.length > 0 &&
    new Set(plan.order).size === plan.order.length &&
    Array.from(plan.order).every((id) => Number.isInteger(id) && id >= 0 && id <= 24) &&
    plan.total === route({ plan, levels: [] }).total &&
    plan.total <= 120 &&
    (!plan.order.includes(14) || (plan.order.at(-1) === 14 && plan.order.some((id) => id < 10)))
  )
}
export type Stage = { id: number; start: number; size: number; name: string }
export function route(room: Pick<GameRoom, 'levels' | 'plan'>) {
  const plan = room.plan
  let cursor = 0
  const stages = (plan?.order ?? room.levels).map((id) => {
    const size = stageSize(id, plan)
    const start = cursor
    cursor += size
    return { id, start, size, name: stageNames[id] }
  })
  return { stages, total: cursor }
}
export function locate(course: ReturnType<typeof route>, step: number) {
  const stage = course.stages.find((s) => step < s.start + s.size) ?? course.stages.at(-1)!
  return { ...stage, round: Math.min(stage.size - 1, step - stage.start) }
}
export function movePlayer(uid: string, step: number, course: ReturnType<typeof route>) {
  const prefix = 'players/' + uid + '/',
    current = locate(course, step)
  return {
    [prefix + 'step']: step,
    [prefix + 'event']: step >= course.total ? -1 : current.id,
    [prefix + 'round']: step >= course.total ? 0 : current.round,
    [prefix + 'prize']: -1,
  }
}
export const rewards: Record<number, string[]> = {
  10: ['pet0', 'gear1'],
  11: ['gear0'],
  12: ['pet1'],
  13: ['gear3'],
  14: ['pet2', 'gear2'],
}
export function progress(
  p: Player,
  course: ReturnType<typeof route>,
  word?: number,
  rawWordId?: number,
): Partial<Player> {
  const step = p.step + 1,
    cur = locate(course, p.step),
    next = locate(course, step),
    done = step === course.total
  const patch: Partial<Player> = {
    step,
    event: done ? -1 : next.id,
    round: done ? 0 : next.round,
    wins: { ...p.wins, ['s' + p.step]: true },
  }
  const dictId = rawWordId !== undefined ? rawWordId : word !== undefined ? wordIds[word] : undefined
  if (dictId !== undefined) patch.found = { ...p.found, [dictId]: true }
  if (
    cur.id >= 10 &&
    cur.id <= 14 &&
    cur.round === cur.size - 1 &&
    !p.rewards?.['event' + cur.id]
  ) {
    patch.rewards = { ...p.rewards, ['event' + cur.id]: true }
    for (const name of rewards[cur.id]) patch.rewards[name] = true
    patch.prize = cur.id
    if (cur.id === 10 || cur.id === 12 || cur.id === 14) patch.buddy = (cur.id - 10) / 2
    if (cur.id !== 12) patch.outfit = cur.id === 10 ? 1 : cur.id === 11 ? 0 : cur.id === 13 ? 3 : 2
  }
  return patch
}
export function tallyProgress(p: Player, course: ReturnType<typeof route>) {
  const stats = { 탐험: 0, 배달: 0, 전투: 0, 보스: 0, 미니게임: 0 }
  for (const s of course.stages)
    for (let i = 0; i < s.size; i++) if (p.wins?.['s' + (s.start + i)]) stats[kind(s.id)]++
  return stats
}
export function shuffle<T>(items: T[], seed: number) {
  const result = items.slice()
  let n = seed | 0
  for (let i = result.length - 1; i > 0; i--) {
    n = (n + 0x6d2b79f5) | 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    const j = ((t ^ (t >>> 14)) >>> 0) % (i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function challenge(room: GameRoom, id: number, round: number, uid: string) {
  let seed = room.plan!.seed
  for (const c of uid) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const bank =
    id === 14
      ? room.levels.flatMap((a) => [a * 3, a * 3 + 1, a * 3 + 2])
      : id === 10
        ? [1, 0, 2]
        : [6, 7, 8]
  const sequence = shuffle(bank, seed + id)
  const target = sequence[round % bank.length]
  const decoys = shuffle(
    bank.filter((n) => n !== target),
    seed + round + 42,
  ).slice(0, 2)
  const cards = shuffle([target, ...decoys], seed + round + 73)
  const type = id === 14 ? round : id === 12 ? 2 : 0
  const [word, meaning, sentence] = missions[target]
  const inkLines = [
    '바닷물이 빠지자 ▰에서 게가 기어 나왔어요.',
    '어두운 밤에 ▰의 불빛을 보고 배가 길을 찾았어요.',
    '사람들은 배를 타기 위해 ▰에서 기다렸어요.',
  ]
  const blank = id === 12 && round < 3 ? inkLines[target - 6] : sentence.replace(word, '▰')
  const prompt = [
    meaning + '. 이 낱말은?',
    '‘' + word + '’의 뜻은 무엇일까?',
    blank,
    meaning + '에 맞는 그림을 골라 줘.',
    '별 조각을 ‘' + meaning + '’에 해당하는 곳으로 옮겨 줘.',
  ][type]
  return { target, cards, type, prompt, word, meaning, sentence: blank.replace('▰', word) }
}
export const parcels = [
  ['토끼', '산기슭에 있는 빨간 지붕 집으로 당근을 배달해 주세요.', '당근 상자', 0, 3],
  ['곰', '산 중턱에 있는 돌탑 옆에 꿀단지를 놓아 주세요.', '꿀단지', 4, 4],
  ['다람쥐', '산마루에 있는 나무 아래로 도토리를 보내 주세요.', '도토리 자루', 8, 5],
  ['여우', '산마루의 빨간 지붕 집에 사과를 주세요.', '빨간 사과', 6, 5],
  ['강아지', '산기슭의 돌탑 옆으로 편지를 보내 주세요.', '편지', 1, 3],
  ['판다', '산 중턱의 나무 아래에 구슬을 놓아 주세요.', '마법 구슬', 5, 4],
  ['토끼', '징검다리를 건너면 나오는 그루터기 위에 사과를 놓아 주세요.', '빨간 사과', 0, 1],
  ['곰', '갈림길에서 오른쪽으로 가면 나오는 덤불 옆에 편지를 놓아 주세요.', '편지', 4, 9],
  ['다람쥐', '오솔길 끝에 있는 바위 틈새에 마법 구슬을 넣어 주세요.', '마법 구슬', 2, 11],
  ['여우', '징검다리를 건너기 전 그루터기에 당근을 놓아 주세요.', '당근 상자', 3, 0],
  ['강아지', '갈림길에서 왼쪽으로 가면 나오는 덤불에 꿀을 주세요.', '꿀단지', 1, 2],
  ['판다', '오솔길에 들어가기 전 아래쪽 바위 틈새로 도토리를 보내 주세요.', '도토리 자루', 5, 10],
] as const
export const parcelNames = [
  '당근 상자',
  '꿀단지',
  '도토리 자루',
  '빨간 사과',
  '편지',
  '마법 구슬',
  '별 조각',
]
export const islandLabels = [
  '징검다리 건너 그루터기',
  '갈림길 왼쪽 덤불',
  '오솔길 끝 바위 틈새',
  '징검다리 앞 그루터기',
  '갈림길 오른쪽 덤불',
  '아래쪽 바위 틈새',
]
export function destination(island: boolean, i: number) {
  return island
    ? islandLabels[i]
    : ['산기슭', '산 중턱', '산마루'][Math.floor(i / 3)] +
        ' ' +
        ['빨간 지붕 집', '돌탑', '나무'][i % 3]
}
