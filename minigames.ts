import { rows } from './data'
import { shuffle } from './journey'

export type MiniGameKind = 'memory' | 'blocks' | 'catch' | 'sort' | 'shelf'

export function miniGameKind(id: number): MiniGameKind {
  switch (id) {
    case 15:
    case 22:
      return 'memory'
    case 16:
    case 21:
      return 'blocks'
    case 17:
    case 23:
      return 'catch'
    case 18:
    case 20:
      return 'sort'
    default:
      return 'shelf'
  }
}

export const miniGameMeta: Record<
  MiniGameKind,
  { badge: string; guide: string; tip: string }
> = {
  memory: {
    badge: '기억의 석판',
    guide: '석판 두 장을 뒤집어 낱말과 알맞은 뜻·그림 짝을 맞춰 봐!',
    tip: '모르는 낱말이 나오면 작은 사전에서 뜻을 찾아봐.',
  },
  blocks: {
    badge: '안개 글자 조립',
    guide: '뜻풀이를 읽고 글자 블록을 차례대로 눌러 낱말을 완성해 봐!',
    tip: '두 번 틀리면 초성 힌트가 나타나.',
  },
  catch: {
    badge: '타이밍 채집',
    guide: '뜻에 맞는 낱말이 중앙 조준원에 왔을 때 잡기 버튼(스페이스)이나 낱말을 눌러 봐!',
    tip: '놓쳐도 다시 지나가니 천천히 뜻을 확인해 봐.',
  },
  sort: {
    badge: '낱말 분류소',
    guide: '가운데 낱말이 어느 상자에 어울리는지 왼쪽·오른쪽 버튼으로 분류해 봐!',
    tip: '화살표 키(←, →)나 숫자 1, 2로도 빠르게 분류할 수 있어.',
  },
  shelf: {
    badge: '가나다 책꽂이',
    guide: '국어사전에 나오는 순서(가나다순)대로 책을 차례대로 눌러 책장에 꽂아 줘!',
    tip: '첫 글자가 같으면 두 번째 글자의 가나다순을 비교해 봐.',
  },
}

function makeSeed(baseSeed: number, id: number, round: number, uid: string) {
  let s = baseSeed ^ (id * 2654435761) ^ (round * 2246822519)
  for (const ch of uid) s = Math.imul(s ^ ch.charCodeAt(0), 16777619)
  return s >>> 0
}

export function wordInitials(word: string) {
  return Array.from(
    word,
    (ch) =>
      'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0) - 44032) / 588)] ?? ch,
  ).join('')
}

export function wordPicture(rowIndex: number): string | null {
  const row = rows[rowIndex]
  if (!row || !row[4] || row[5] === undefined) return null
  return row[4].split(' ')[+row[5]] ?? null
}

// 1. Memory Card Match (id=15: 3 pairs / id=22: 4 pairs)
export type MemoryCard = {
  cardId: string
  pairId: number // rowIndex in rows
  face: 'word' | 'clue'
  text: string
  picture: string | null
}
export type MemoryPuzzle = {
  pairs: number
  cards: MemoryCard[]
  rewardWordId: number
}
const memoryPools: Record<number, number[]> = {
  15: [0, 1, 2, 16, 25, 36, 39, 43, 45, 15, 29, 34],
  22: [56, 57, 58, 22, 50, 51, 52, 53, 54, 59, 60, 62, 63, 64, 21, 38],
}
export function buildMemory(id: number, round: number, seed: number, uid: string): MemoryPuzzle {
  const pairs = id === 22 ? 4 : 3
  const pool = shuffle(memoryPools[id] ?? memoryPools[15], makeSeed(seed, id, 0, uid))
  const picked: number[] = []
  for (let i = 0; i < pairs; i++) picked.push(pool[(round * pairs + i) % pool.length])
  const raw: MemoryCard[] = picked.flatMap((rowIdx) => {
    const [word, meaning] = rows[rowIdx]
    const pic = wordPicture(rowIdx)
    return [
      { cardId: `${rowIdx}-w`, pairId: rowIdx, face: 'word' as const, text: word, picture: null },
      {
        cardId: `${rowIdx}-c`,
        pairId: rowIdx,
        face: 'clue' as const,
        text: meaning,
        picture: pic,
      },
    ]
  })
  return {
    pairs,
    cards: shuffle(raw, makeSeed(seed, id, round + 11, uid)),
    rewardWordId: picked[0],
  }
}

// 2. Syllable Block Assembly (id=16: Part 1 / id=21: Part 2)
export type BlocksPuzzle = {
  wordId: number
  word: string
  meaning: string
  example: string
  initials: string
  picture: string | null
  letters: string[]
  pool: { id: number; ch: string }[]
}
const blockPools: Record<number, number[]> = {
  16: [3, 4, 5, 17, 23, 24, 32, 38, 40, 47, 20, 37, 26, 49],
  21: [50, 51, 52, 53, 54, 59, 60, 61, 62, 63, 64, 44, 42, 30],
}
const decoySyllables = '가나도라리마바사산수아안어여오우이일자장전조지차초타파하해호물길별눈달빛'
export function buildBlocks(id: number, round: number, seed: number, uid: string): BlocksPuzzle {
  const ordered = shuffle(blockPools[id] ?? blockPools[16], makeSeed(seed, id, 0, uid))
  const wordId = ordered[round % ordered.length]
  const [word, meaning, example] = rows[wordId]
  const letters = Array.from(word)
  const used = new Set(letters)
  const decoyPool = shuffle(
    Array.from(decoySyllables).filter((ch) => !used.has(ch)),
    makeSeed(seed, id, round + 29, uid),
  )
  const decoyCount = Math.max(3, 7 - letters.length)
  const combined = shuffle(
    [...letters, ...decoyPool.slice(0, decoyCount)],
    makeSeed(seed, id, round + 53, uid),
  ).map((ch, idx) => ({ id: idx, ch }))
  return {
    wordId,
    word,
    meaning,
    example,
    initials: wordInitials(word),
    picture: wordPicture(wordId),
    letters,
    pool: combined,
  }
}

// 3. Timing Catch — Fishing (id=17) & Shooting Stars (id=23)
export type CatchOption = {
  wordId: number
  word: string
  meaning: string
  isTarget: boolean
}
export type CatchPuzzle = {
  theme: 'fish' | 'star'
  targetId: number
  word: string
  prompt: string
  example: string
  options: CatchOption[]
}
const catchPools: Record<number, number[]> = {
  17: [6, 7, 8, 16, 20, 27, 28, 33, 38, 41, 46, 48, 49],
  23: [59, 60, 61, 21, 22, 34, 53, 54, 55, 62, 63, 64, 30],
}
// Unambiguous context clues so only the single target word fits each blank.
const catchBlanks: Record<number, string> = {
  6: '썰물 때 드러난 □에서 게와 조개를 잡았다.',
  7: '어두운 밤 □가 불빛으로 배의 길을 밝힌다.',
  8: '여객선이 사람과 짐을 싣고 □에 닿았다.',
  16: '징검다리가 놓인 맑은 □에 발을 담갔다.',
  20: '강을 건너려고 □에서 작은 나무배를 탔다.',
  27: '돌을 던지자 수면에 잔잔한 □이 동그랗게 퍼졌다.',
  28: '바닷물이 육지 쪽으로 차오르는 □ 때가 되었다.',
  33: '바닷물이 빠져나가는 □ 때가 되자 진흙 땅이 드러났다.',
  38: '햇빛을 받아 반짝이는 잔물결인 □이 눈부시다.',
  41: '단단한 껍데기 두 장을 가진 □가 입을 벌린다.',
  46: '바람이 세게 불어 바다에 큰 □가 철썩 친다.',
  48: '바다와 육지가 맞닿은 □을 따라 걸었다.',
  49: '땅이 움푹 팬 곳에 물이 많이 고인 □에 달이 비친다.',
  59: '해가 진 뒤 서쪽 하늘에 눈썹처럼 가는 □이 떴다.',
  60: '밤하늘의 별들을 선으로 이어 곰 모양 □를 찾았다.',
  61: '멀리 있는 달 표면을 크게 살펴보는 □을 들여다보았다.',
  21: '해가 질 무렵 서쪽 하늘이 붉은 □로 물들었다.',
  22: '겨울 아침 나뭇가지마다 하얀 꽃처럼 □이 피었다.',
  34: '작은 물방울이 땅 가까이 떠서 앞이 뿌옇던 □가 걷혔다.',
  53: '바람의 힘으로 큰 날개를 돌려 곡식을 빻는 □가 돌아간다.',
  54: '지붕 위 화살표가 바람의 방향을 알려 주는 □를 보았다.',
  55: '실을 매어 바람을 타고 하늘 높이 날리는 □을 띄웠다.',
  62: '긴 종이를 돌돌 말아 둔 □를 펼치니 옛 지도가 나왔다.',
  63: '새의 깃털 끝을 깎아 잉크를 묻혀 쓰는 □으로 편지를 썼다.',
  64: '임금이 머리에 쓰는 보석 박힌 □이 반짝인다.',
  30: '지도 끝 비밀 상자에서 아주 귀한 □을 찾아냈다.',
}
export function buildCatch(id: number, round: number, seed: number, uid: string): CatchPuzzle {
  const theme = id === 23 ? 'star' : 'fish'
  const basePool = catchPools[id] ?? catchPools[17]
  const ordered = shuffle(basePool, makeSeed(seed, id, 0, uid))
  const targetId = ordered[round % ordered.length]
  const decoys = shuffle(
    basePool.filter((idx) => idx !== targetId),
    makeSeed(seed, id, round + 19, uid),
  ).slice(0, 2)
  const [word, meaning, example] = rows[targetId]
  const options = shuffle([targetId, ...decoys], makeSeed(seed, id, round + 37, uid)).map(
    (idx) => ({
      wordId: idx,
      word: rows[idx][0],
      meaning: rows[idx][1],
      isTarget: idx === targetId,
    }),
  )
  const blankPrompt = catchBlanks[targetId]
  const useBlank = round % 2 === 1 && !!blankPrompt
  return {
    theme,
    targetId,
    word,
    prompt: useBlank ? blankPrompt : meaning,
    example,
    options,
  }
}

// 4. Category Sorting (id=18: Water vs Land / id=20: Nature vs Object)
export type SortItem = {
  wordId: number
  word: string
  meaning: string
  side: 0 | 1
}
export type SortPuzzle = {
  leftLabel: string
  rightLabel: string
  items: SortItem[]
  rewardWordId: number
}
const sortDecks: Record<
  number,
  { leftLabel: string; rightLabel: string; left: number[]; right: number[] }
> = {
  18: {
    leftLabel: '물과 바다',
    rightLabel: '산과 땅',
    left: [0, 6, 8, 16, 20, 27, 28, 33, 38, 41, 46, 47, 48, 49],
    right: [1, 2, 3, 4, 5, 17, 24, 25, 29, 32, 39, 40, 43],
  },
  20: {
    leftLabel: '자연·날씨',
    rightLabel: '물건·도구',
    left: [15, 21, 22, 27, 28, 33, 34, 38, 39, 46, 59, 60],
    right: [18, 19, 31, 35, 42, 50, 51, 52, 53, 54, 55, 57, 58, 61, 62, 63, 64],
  },
}
export function buildSort(id: number, round: number, seed: number, uid: string): SortPuzzle {
  const deck = sortDecks[id] ?? sortDecks[18]
  const leftPool = shuffle(deck.left, makeSeed(seed, id, 0, uid))
  const rightPool = shuffle(deck.right, makeSeed(seed, id, 1, uid))
  const picked: SortItem[] = [0, 1].flatMap((offset) => {
    const lIdx = leftPool[(round * 2 + offset) % leftPool.length]
    const rIdx = rightPool[(round * 2 + offset) % rightPool.length]
    return [
      { wordId: lIdx, word: rows[lIdx][0], meaning: rows[lIdx][1], side: 0 as const },
      { wordId: rIdx, word: rows[rIdx][0], meaning: rows[rIdx][1], side: 1 as const },
    ]
  })
  const items = shuffle(picked, makeSeed(seed, id, round + 41, uid))
  return {
    leftLabel: deck.leftLabel,
    rightLabel: deck.rightLabel,
    items,
    rewardWordId: items[0].wordId,
  }
}

// 5. Dictionary Alphabetical Shelf Sort (id=19: Distinct Initials / id=24: Same-Initial Deep Sort)
export type ShelfBook = {
  wordId: number
  word: string
  meaning: string
  color: string
}
export type ShelfPuzzle = {
  books: ShelfBook[]
  sortedIds: number[]
  rewardWordId: number
  advanced: boolean
}
const bookColors = ['#d9534f', '#3b82c4', '#4fa36b', '#9362bd', '#d98c36', '#2e9e9b']
const advancedShelfSets: number[][] = [
  [3, 32, 5, 8], // 산기슭, 산길, 산마루, 선착장
  [15, 9, 16, 6], // 가랑비, 갈림길, 개울, 갯벌
  [20, 21, 22, 56], // 나루, 노을, 눈꽃, 눈사람
  [26, 61, 27, 28], // 마루, 망원경, 물결, 밀물
  [51, 29, 60, 30], // 바구니, 바위, 별자리, 보물
  [14, 58, 40, 41], // 자물쇠, 장갑, 절벽, 조개
]
export function buildShelf(id: number, round: number, seed: number, uid: string): ShelfPuzzle {
  const advanced = id === 24
  let chosen: number[]
  if (advanced) {
    const sets = shuffle(advancedShelfSets, makeSeed(seed, id, 0, uid))
    chosen = sets[round % sets.length]
  } else {
    const all = shuffle(
      rows.map((_, idx) => idx),
      makeSeed(seed, id, round + 7, uid),
    )
    const seenInitial = new Set<string>()
    chosen = []
    for (const idx of all) {
      const ch = wordInitials(rows[idx][0])[0]
      if (!seenInitial.has(ch)) {
        seenInitial.add(ch)
        chosen.push(idx)
        if (chosen.length === 4) break
      }
    }
  }
  const sortedIds = [...chosen].sort((a, b) => rows[a][0].localeCompare(rows[b][0], 'ko'))
  let display = shuffle(chosen, makeSeed(seed, id, round + 61, uid))
  // Ensure cards do not start already completely sorted
  if (display.every((v, i) => v === sortedIds[i])) display = [...display].reverse()
  const books: ShelfBook[] = display.map((wordId, i) => ({
    wordId,
    word: rows[wordId][0],
    meaning: rows[wordId][1],
    color: bookColors[(wordId + i) % bookColors.length],
  }))
  return {
    books,
    sortedIds,
    rewardWordId: sortedIds[0],
    advanced,
  }
}
