import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, LibraryBig, Sparkles, ArrowLeft, ArrowRight, Fish } from 'lucide-react'
import { tone } from './audio'
import { getBgImage, miniGameBgKey } from './backgrounds'
import { Avatar } from './scene'
import { stageNames } from './journey'
import {
  buildBlocks,
  buildCatch,
  buildMemory,
  buildShelf,
  buildSort,
  miniGameKind,
  miniGameMeta,
  type BlocksPuzzle,
  type CatchPuzzle,
  type MemoryPuzzle,
  type ShelfPuzzle,
  type SortPuzzle,
} from './minigames'
import type { GameRoom, Player } from './types'

type Props = {
  p: Player
  room: GameRoom
  id: number
  round: number
  size: number
  uid: string
  low: boolean
  sound: boolean
  frozen: boolean
  win: (rawWordId: number) => Promise<boolean>
  book: () => void
  album: () => void
}

export function MiniGame(props: Props) {
  const { p, room, id, round, size, uid, low, sound, frozen, book, album } = props
  const kind = miniGameKind(id)
  const meta = miniGameMeta[kind]
  const seed = room.plan?.seed ?? 1
  const [note, setNote] = useState(meta.guide)
  const [clearedWord, setClearedWord] = useState<number | null>(null)
  const [pendingWord, setPendingWord] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [combo, setCombo] = useState(0)
  const lockRef = useRef(false)
  const frozenRef = useRef(frozen)
  frozenRef.current = frozen
  const winRef = useRef(props.win)
  winRef.current = props.win

  const bgKey = miniGameBgKey(id)
  const [bgUrl, setBgUrl] = useState<string>('')
  useEffect(() => {
    if (!bgKey) {
      setBgUrl('')
      return
    }
    const img = getBgImage(bgKey, () => {
      const loaded = getBgImage(bgKey)
      if (loaded) setBgUrl(loaded.src)
    })
    setBgUrl(img ? img.src : '')
  }, [bgKey])

  useEffect(() => {
    lockRef.current = false
    setClearedWord(null)
    setPendingWord(null)
    setSaving(false)
    setFailed(false)
    setNote(meta.guide)
  }, [id, round, meta.guide])

  function chime(hz: number, d = 0.16) {
    if (sound && !room.mute) tone(hz, d)
  }

  async function commit(rawWordId: number) {
    if (lockRef.current) return
    setClearedWord(rawWordId)
    if (frozenRef.current) {
      setPendingWord(rawWordId)
      return
    }
    setPendingWord(null)
    lockRef.current = true
    setSaving(true)
    setFailed(false)
    try {
      const ok = await winRef.current(rawWordId)
      if (!ok) {
        if (frozenRef.current) setPendingWord(rawWordId)
        else setFailed(true)
        lockRef.current = false
      }
    } catch {
      if (frozenRef.current) setPendingWord(rawWordId)
      else setFailed(true)
      lockRef.current = false
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!frozen && pendingWord !== null && !lockRef.current) {
      const word = pendingWord
      setPendingWord(null)
      void commit(word)
    }
  }, [frozen, pendingWord])

  const puzzleData = useMemo(() => {
    if (kind === 'memory') return { kind, data: buildMemory(id, round, seed, uid) } as const
    if (kind === 'blocks') return { kind, data: buildBlocks(id, round, seed, uid) } as const
    if (kind === 'catch') return { kind, data: buildCatch(id, round, seed, uid) } as const
    if (kind === 'sort') return { kind, data: buildSort(id, round, seed, uid) } as const
    return { kind: 'shelf', data: buildShelf(id, round, seed, uid) } as const
  }, [kind, id, round, seed, uid])

  const locked = frozen || saving || clearedWord !== null
  const foundCount = Object.values(p.found ?? {}).filter(Boolean).length

  return (
    <section
      className={`minigame mg-${kind} m${id}${frozen ? ' frozen' : ''}`}
      aria-label={stageNames[id]}
      style={
        bgUrl
          ? { backgroundImage: `linear-gradient(#1f1733b0, #1f1733cc), url(${bgUrl})` }
          : undefined
      }
    >
      <div className="mg-top">
        <span className="mg-badge">
          <Sparkles /> {meta.badge}
        </span>
        {combo >= 2 && <span className="mg-combo">{combo} 연속!</span>}
        <div className="mg-progress">
          라운드{' '}
          <span className="gauge">
            {Array.from({ length: size }, (_, i) => (
              <i key={i} className={i < round ? 'done' : i === round ? 'now' : 'empty'} />
            ))}
          </span>{' '}
          {Math.min(round + 1, size)}/{size}
        </div>
      </div>

      <div className="mg-stage">
        {puzzleData.kind === 'memory' && (
          <MemoryStage
            key={`${id}-${round}`}
            puzzle={puzzleData.data}
            locked={locked}
            low={low}
            chime={chime}
            onFeedback={setNote}
            onCombo={setCombo}
            onComplete={commit}
          />
        )}
        {puzzleData.kind === 'blocks' && (
          <BlocksStage
            key={`${id}-${round}`}
            puzzle={puzzleData.data}
            locked={locked}
            chime={chime}
            onFeedback={setNote}
            onCombo={setCombo}
            onComplete={commit}
          />
        )}
        {puzzleData.kind === 'catch' && (
          <CatchStage
            key={`${id}-${round}`}
            id={id}
            puzzle={puzzleData.data}
            locked={locked}
            low={low}
            chime={chime}
            onFeedback={setNote}
            onCombo={setCombo}
            onComplete={commit}
          />
        )}
        {puzzleData.kind === 'sort' && (
          <SortStage
            key={`${id}-${round}`}
            puzzle={puzzleData.data}
            locked={locked}
            chime={chime}
            onFeedback={setNote}
            onCombo={setCombo}
            onComplete={commit}
          />
        )}
        {puzzleData.kind === 'shelf' && (
          <ShelfStage
            key={`${id}-${round}`}
            puzzle={puzzleData.data}
            locked={locked}
            chime={chime}
            onFeedback={setNote}
            onCombo={setCombo}
            onComplete={commit}
          />
        )}
      </div>

      <div className="mg-bar">
        <div className="riddle" role="status">
          {frozen && clearedWord !== null ? (
            '선생님이 잠시 멈췄어요. 계속하기를 누르면 이어서 저장돼요.'
          ) : failed && clearedWord !== null ? (
            <button onClick={() => void commit(clearedWord)}>저장 실패 · 다시 저장</button>
          ) : saving ? (
            '잘했어! 다음 라운드를 준비하고 있어요…'
          ) : (
            note
          )}
        </div>
        <div className="mg-tools">
          <button className="event-album" aria-label={'도감 ' + foundCount} onClick={album}>
            <LibraryBig />
            <small>도감 {foundCount}</small>
          </button>
          <button className="lexicon" aria-label="작은 사전" onClick={book}>
            <BookOpen />
            <small>작은 사전</small>
          </button>
        </div>
      </div>
    </section>
  )
}

/* 1. 기억의 석판 (Memory Card Match) */
function MemoryStage({
  puzzle,
  locked,
  low,
  chime,
  onFeedback,
  onCombo,
  onComplete,
}: {
  puzzle: MemoryPuzzle
  locked: boolean
  low: boolean
  chime: (hz: number, d?: number) => void
  onFeedback: (msg: string) => void
  onCombo: React.Dispatch<React.SetStateAction<number>>
  onComplete: (wordId: number) => void
}) {
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function flip(index: number) {
    if (locked || busy || open.includes(index) || matched.includes(puzzle.cards[index].pairId))
      return
    chime(440, 0.1)
    const next = [...open, index]
    setOpen(next)
    if (next.length < 2) return
    const [a, b] = next.map((i) => puzzle.cards[i])
    if (a.pairId === b.pairId) {
      const done = [...matched, a.pairId]
      setMatched(done)
      setOpen([])
      onCombo((c) => c + 1)
      chime(784, 0.2)
      const wordCard = a.face === 'word' ? a : b
      onFeedback(`‘${wordCard.text}’ 짝을 찾았어! (${done.length}/${puzzle.pairs})`)
      if (done.length === puzzle.pairs) {
        setBusy(true)
        timerRef.current = window.setTimeout(() => onComplete(puzzle.rewardWordId), low ? 220 : 520)
      }
    } else {
      setBusy(true)
      onCombo(0)
      chime(210, 0.18)
      onFeedback('짝이 달라요. 뜻을 떠올려 다시 뒤집어 봐!')
      timerRef.current = window.setTimeout(
        () => {
          setOpen([])
          setBusy(false)
        },
        low ? 360 : 780,
      )
    }
  }

  const flipRef = useRef(flip)
  flipRef.current = flip
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        (e.target as Element | null)?.closest('input, select, textarea')
      )
        return
      if (/^[1-8]$/.test(e.key) && Number(e.key) <= puzzle.cards.length)
        flipRef.current(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [puzzle.cards.length])

  return (
    <div className={`memory-grid pairs-${puzzle.pairs}`}>
      {puzzle.cards.map((card, i) => {
        const isMatched = matched.includes(card.pairId)
        const isUp = isMatched || open.includes(i)
        return (
          <button
            key={card.cardId}
            type="button"
            disabled={locked || isMatched}
            aria-pressed={isUp}
            aria-label={
              isUp ? `${i + 1}번 ${card.text}` : `${i + 1}번 석판 뒤집기`
            }
            data-pair={card.pairId}
            className={`mem-card${isUp ? ' flipped' : ''}${isMatched ? ' matched' : ''}`}
            onClick={() => flip(i)}
          >
            <small>{i + 1}</small>
            {isUp ? (
              card.face === 'word' ? (
                <strong className="mem-word">{card.text}</strong>
              ) : (
                <span className="mem-clue">
                  {card.picture && <Avatar i={0} s={card.picture} />}
                  <span>{card.text}</span>
                </span>
              )
            ) : (
              <span className="mem-back">✦</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/* 2. 안개 글자 조립 (Syllable Block Assembly) */
function BlocksStage({
  puzzle,
  locked,
  chime,
  onFeedback,
  onCombo,
  onComplete,
}: {
  puzzle: BlocksPuzzle
  locked: boolean
  chime: (hz: number, d?: number) => void
  onFeedback: (msg: string) => void
  onCombo: React.Dispatch<React.SetStateAction<number>>
  onComplete: (wordId: number) => void
}) {
  const [usedIds, setUsedIds] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shakeId, setShakeId] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function pickTile(tile: { id: number; ch: string }) {
    if (locked || done || usedIds.includes(tile.id)) return
    const expected = puzzle.letters[usedIds.length]
    if (tile.ch === expected) {
      const next = [...usedIds, tile.id]
      setUsedIds(next)
      setShakeId(null)
      chime(523 + next.length * 90, 0.14)
      if (next.length === puzzle.letters.length) {
        setDone(true)
        onCombo((c) => c + 1)
        chime(880, 0.25)
        onFeedback(`정답! ‘${puzzle.word}’ — ${puzzle.example}`)
        timerRef.current = window.setTimeout(() => onComplete(puzzle.wordId), 520)
      } else {
        onFeedback(`${next.length}/${puzzle.letters.length} 글자를 맞혔어!`)
      }
    } else {
      const nextMiss = mistakes + 1
      setMistakes(nextMiss)
      setShakeId(tile.id)
      onCombo(0)
      chime(190, 0.18)
      onFeedback(
        nextMiss >= 2
          ? `초성 힌트: ${puzzle.initials} · 작은 사전에서 찾아볼까?`
          : '다른 글자를 골라 봐!',
      )
    }
  }

  const pickRef = useRef(pickTile)
  pickRef.current = pickTile
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        (e.target as Element | null)?.closest('input, select, textarea')
      )
        return
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= puzzle.pool.length)
        pickRef.current(puzzle.pool[Number(e.key) - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [puzzle.pool])

  return (
    <div className="blocks-wrap">
      <div className="blocks-clue">
        {puzzle.picture && <Avatar i={0} s={puzzle.picture} />}
        <div>
          <p>{puzzle.meaning}</p>
          {mistakes >= 2 && <span className="hint-pill">초성 힌트 · {puzzle.initials}</span>}
        </div>
      </div>
      <div className="blocks-slots" aria-label="낱말 빈칸">
        {puzzle.letters.map((ch, i) => (
          <span key={i} className={`slot${i < usedIds.length ? ' filled' : i === usedIds.length ? ' next' : ''}`}>
            {i < usedIds.length ? ch : '?'}
          </span>
        ))}
      </div>
      <div className="blocks-pool">
        {puzzle.pool.map((tile, idx) => {
          const isUsed = usedIds.includes(tile.id)
          return (
            <button
              key={tile.id}
              type="button"
              disabled={locked || done || isUsed}
              className={`tile${isUsed ? ' used' : ''}${shakeId === tile.id ? ' shake' : ''}`}
              aria-label={`${idx + 1}번 글자 ${tile.ch}`}
              onClick={() => pickTile(tile)}
            >
              <small>{idx + 1}</small>
              <strong>{tile.ch}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  const r = Math.min(radius, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/* 3. 윤슬 낚시터 / 별똥별 잡기 (Canvas Timing Catch) */
function CatchStage({
  id,
  puzzle,
  locked,
  low,
  chime,
  onFeedback,
  onCombo,
  onComplete,
}: {
  id: number
  puzzle: CatchPuzzle
  locked: boolean
  low: boolean
  chime: (hz: number, d?: number) => void
  onFeedback: (msg: string) => void
  onCombo: React.Dispatch<React.SetStateAction<number>>
  onComplete: (wordId: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const positionsRef = useRef<number[]>([80, 240, 400])
  const timerRef = useRef<number | undefined>(undefined)
  const [done, setDone] = useState(false)
  const [hitIdx, setHitIdx] = useState<number | null>(null)
  const lockedRef = useRef(locked || done)
  lockedRef.current = locked || done

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  useEffect(() => {
    if (low) onFeedback('절전 모드에서는 번호(1~3)나 아래 낱말 버튼을 눌러 골라 봐!')
  }, [low, onFeedback])

  const captureHalf = 76

  function attemptCatch(index?: number) {
    if (lockedRef.current) return
    let picked = index
    if (picked === undefined) {
      let best = 0,
        bestDist = Infinity
      positionsRef.current.forEach((x, i) => {
        const d = Math.abs(x - 240)
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      })
      if (bestDist > captureHalf) {
        chime(230, 0.14)
        onFeedback('낱말이 중앙 황금 원 안에 들어올 때 눌러 봐!')
        return
      }
      picked = best
    }
    const opt = puzzle.options[picked]
    if (opt.isTarget) {
      setDone(true)
      setHitIdx(picked)
      onCombo((c) => c + 1)
      chime(880, 0.25)
      onFeedback(`대단해! ‘${opt.word}’을(를) 잡았어!`)
      timerRef.current = window.setTimeout(() => onComplete(puzzle.targetId), low ? 220 : 520)
    } else {
      onCombo(0)
      chime(190, 0.18)
      onFeedback(`앗! ‘${opt.word}’은(는) “${opt.meaning}”이야. 다시 노려 봐!`)
    }
  }

  const catchRef = useRef(attemptCatch)
  catchRef.current = attemptCatch

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const bgKey = miniGameBgKey(id)
    let frame = 0,
      last = performance.now(),
      elapsed = 0
    const laneY = [54, 102, 150]
    const speeds = low ? [0, 0, 0] : [58, -50, 64]
    const starts = [95, 240, 385]

    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (document.hidden) {
        last = now
        return
      }
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!lockedRef.current) elapsed += dt
      ctx!.clearRect(0, 0, 960, 400)
      const bg = bgKey ? getBgImage(bgKey) : null
      if (bg) ctx!.drawImage(bg, 0, 0, 960, 400)
      else {
        const g = ctx!.createLinearGradient(0, 0, 0, 400)
        g.addColorStop(0, puzzle.theme === 'star' ? '#1c1845' : '#2c93c7')
        g.addColorStop(1, puzzle.theme === 'star' ? '#4a3d80' : '#65d1d8')
        ctx!.fillStyle = g
        ctx!.fillRect(0, 0, 960, 400)
      }
      ctx!.save()
      ctx!.scale(2, 2)

      // Center aiming reticle aligned with captureHalf
      if (!low) {
        ctx!.strokeStyle = '#ffdf6b'
        ctx!.lineWidth = 3
        ctx!.setLineDash([6, 4])
        roundedRectPath(ctx!, 240 - captureHalf, 20, captureHalf * 2, 160, 18)
        ctx!.stroke()
        ctx!.setLineDash([])
        ctx!.fillStyle = '#fff5b822'
        ctx!.fill()
      }

      const colors =
        puzzle.theme === 'star'
          ? ['#ffcf48', '#8ce8ff', '#f3a4ff']
          : ['#ff884d', '#ffd447', '#6be0c8']

      puzzle.options.forEach((opt, i) => {
        const rawX = starts[i] + elapsed * speeds[i]
        const x = low ? starts[i] : ((((rawX + 60) % 600) + 600) % 600) - 60
        positionsRef.current[i] = x
        const y = laneY[i] + (low ? 0 : Math.sin(elapsed * 3.5 + i * 2) * 4)
        const inZone = Math.abs(x - 240) <= captureHalf

        ctx!.save()
        ctx!.translate(Math.round(x), Math.round(y))
        if (puzzle.theme === 'fish') {
          const dir = speeds[i] < 0 ? -1 : 1
          ctx!.fillStyle = '#2d1e38'
          ctx!.beginPath()
          ctx!.ellipse(0, 0, 39, 17, 0, 0, Math.PI * 2)
          ctx!.fill()
          ctx!.fillStyle = colors[i]
          ctx!.beginPath()
          ctx!.ellipse(0, 0, 36, 14, 0, 0, Math.PI * 2)
          ctx!.fill()
          // Tail fin
          ctx!.beginPath()
          ctx!.moveTo(-34 * dir, 0)
          ctx!.lineTo(-48 * dir, -11)
          ctx!.lineTo(-48 * dir, 11)
          ctx!.closePath()
          ctx!.fill()
          // Eye
          ctx!.fillStyle = '#2d1e38'
          ctx!.fillRect(24 * dir - 2, -5, 4, 4)
        } else {
          // Glowing shooting star pill
          ctx!.fillStyle = '#ffffff44'
          ctx!.fillRect(-52, -4, 40, 8)
          ctx!.fillStyle = '#2d1e38'
          roundedRectPath(ctx!, -42, -16, 84, 32, 16)
          ctx!.fill()
          ctx!.fillStyle = colors[i]
          roundedRectPath(ctx!, -39, -13, 78, 26, 13)
          ctx!.fill()
        }
        if (inZone && !low) {
          ctx!.strokeStyle = '#ffffff'
          ctx!.lineWidth = 2
          ctx!.strokeRect(-42, -18, 84, 36)
        }
        ctx!.font = '15px Jua, sans-serif'
        ctx!.textAlign = 'center'
        ctx!.textBaseline = 'middle'
        ctx!.fillStyle = '#2c1c36'
        ctx!.fillText(opt.word, 0, 1)
        ctx!.restore()
      })
      ctx!.restore()
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [id, puzzle, low])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]'))
        return
      const target = e.target as Element | null
      if (e.key === ' ' || e.key === 'Enter') {
        if (low || target?.closest('button, a, input, select, textarea')) return
        e.preventDefault()
        catchRef.current()
      } else if (/^[123]$/.test(e.key)) {
        if (target?.closest('input, select, textarea')) return
        catchRef.current(Number(e.key) - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [low])

  function clickCanvas(e: React.PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect()
    const u = ((e.clientX - b.left) * 480) / b.width
    const v = ((e.clientY - b.top) * 200) / b.height
    const laneY = [54, 102, 150]
    let direct = -1
    positionsRef.current.forEach((x, i) => {
      if (Math.abs(u - x) < 52 && Math.abs(v - laneY[i]) < 24) direct = i
    })
    if (direct >= 0) attemptCatch(direct)
    else if (!low) attemptCatch()
  }

  return (
    <div className="catch-wrap">
      <div className="catch-prompt">
        <Fish /> {puzzle.prompt}
      </div>
      <div className="catch-arena">
        <canvas
          ref={canvasRef}
          width="960"
          height="400"
          aria-label="지나가는 낱말 잡기 화면"
          onPointerDown={clickCanvas}
        />
      </div>
      <div className="catch-controls">
        {!low && (
          <button
            type="button"
            className="primary catch-btn"
            disabled={locked || done}
            onClick={() => attemptCatch()}
          >
            {puzzle.theme === 'star' ? '별똥별 잡기! (Space)' : '지금 낚기! (Space)'}
          </button>
        )}
        {puzzle.options.map((opt, i) => (
          <button
            key={opt.wordId}
            type="button"
            disabled={locked || done}
            className={hitIdx === i ? 'active' : ''}
            onClick={() => attemptCatch(i)}
          >
            <small>{i + 1}</small> {opt.word}
          </button>
        ))}
      </div>
    </div>
  )
}

/* 4. 낱말 분류소 (Left / Right Category Sorting) */
function SortStage({
  puzzle,
  locked,
  chime,
  onFeedback,
  onCombo,
  onComplete,
}: {
  puzzle: SortPuzzle
  locked: boolean
  chime: (hz: number, d?: number) => void
  onFeedback: (msg: string) => void
  onCombo: React.Dispatch<React.SetStateAction<number>>
  onComplete: (wordId: number) => void
}) {
  const [index, setIndex] = useState(0)
  const [shake, setShake] = useState(0)
  const [done, setDone] = useState(false)
  const dragX = useRef<number | null>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const item = puzzle.items[Math.min(index, puzzle.items.length - 1)]

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function classify(side: 0 | 1) {
    if (locked || done) return
    if (item.side === side) {
      const next = index + 1
      onCombo((c) => c + 1)
      chime(660 + next * 55, 0.16)
      if (next >= puzzle.items.length) {
        setDone(true)
        onFeedback(`모두 정확하게 분류했어! (${puzzle.items.length}/${puzzle.items.length})`)
        timerRef.current = window.setTimeout(() => onComplete(puzzle.rewardWordId), 460)
      } else {
        setIndex(next)
        onFeedback(`정답! ‘${item.word}’ 분류 완료 (${next}/${puzzle.items.length})`)
      }
    } else {
      setShake((n) => n + 1)
      onCombo(0)
      chime(190, 0.18)
      onFeedback(`다시 살펴봐! ‘${item.word}’ · ${item.meaning}`)
    }
  }

  const classifyRef = useRef(classify)
  classifyRef.current = classify
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        (e.target as Element | null)?.closest('input, select, textarea')
      )
        return
      if (e.key === 'ArrowLeft' || e.key === '1') {
        e.preventDefault()
        classifyRef.current(0)
      } else if (e.key === 'ArrowRight' || e.key === '2') {
        e.preventDefault()
        classifyRef.current(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="sort-wrap">
      <div className="sort-count">
        분류 진행 {Math.min(index + (done ? 1 : 0), puzzle.items.length)}/{puzzle.items.length}
      </div>
      <div className="sort-arena">
        <button
          type="button"
          className="sort-bin left"
          disabled={locked || done}
          onClick={() => classify(0)}
        >
          <ArrowLeft />
          <strong>{puzzle.leftLabel}</strong>
          <small>1 또는 ←</small>
        </button>

        <div
          key={`${item.wordId}-${shake}`}
          className={`sort-card${shake ? ' shake' : ''}`}
          onPointerDown={(e) => {
            dragX.current = e.clientX
          }}
          onPointerUp={(e) => {
            if (dragX.current === null) return
            const dx = e.clientX - dragX.current
            dragX.current = null
            if (dx < -45) classify(0)
            else if (dx > 45) classify(1)
          }}
        >
          <strong>{item.word}</strong>
          <small>좌우로 밀거나 버튼을 눌러 봐</small>
        </div>

        <button
          type="button"
          className="sort-bin right"
          disabled={locked || done}
          onClick={() => classify(1)}
        >
          <ArrowRight />
          <strong>{puzzle.rightLabel}</strong>
          <small>2 또는 →</small>
        </button>
      </div>
    </div>
  )
}

/* 5. 가나다 책꽂이 (Dictionary Alphabetical Shelf Sort) */
function ShelfStage({
  puzzle,
  locked,
  chime,
  onFeedback,
  onCombo,
  onComplete,
}: {
  puzzle: ShelfPuzzle
  locked: boolean
  chime: (hz: number, d?: number) => void
  onFeedback: (msg: string) => void
  onCombo: React.Dispatch<React.SetStateAction<number>>
  onComplete: (wordId: number) => void
}) {
  const [placed, setPlaced] = useState<number[]>([])
  const [shakeId, setShakeId] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function pickBook(wordId: number) {
    if (locked || done || placed.includes(wordId)) return
    const expected = puzzle.sortedIds[placed.length]
    if (wordId === expected) {
      const next = [...placed, wordId]
      setPlaced(next)
      setShakeId(null)
      onCombo((c) => c + 1)
      chime(523 + next.length * 80, 0.16)
      if (next.length === puzzle.sortedIds.length) {
        setDone(true)
        chime(880, 0.25)
        onFeedback('완벽한 가나다순이야! 책장이 반짝반짝해졌어!')
        timerRef.current = window.setTimeout(() => onComplete(puzzle.rewardWordId), 520)
      } else {
        onFeedback(`${next.length}번째 책을 꽂았어! 다음 가나다순 책을 골라 봐.`)
      }
    } else {
      setShakeId(wordId)
      onCombo(0)
      chime(190, 0.18)
      onFeedback(
        puzzle.advanced
          ? '가나다순으로 더 먼저 오는 책이 있어! 첫 글자가 같으면 둘째 글자를 비교해 봐.'
          : '가나다순으로 더 먼저 오는 낱말이 있어! 위쪽 가나다 표를 확인해 봐.',
      )
    }
  }

  const pickRef = useRef(pickBook)
  pickRef.current = pickBook
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        (e.target as Element | null)?.closest('input, select, textarea')
      )
        return
      if (/^[1-4]$/.test(e.key) && Number(e.key) <= puzzle.books.length)
        pickRef.current(puzzle.books[Number(e.key) - 1].wordId)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [puzzle.books])

  return (
    <div className="shelf-wrap">
      <div className="ganada-strip" aria-hidden="true">
        {'ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'}
      </div>
      <div className="bookshelf" aria-label="가나다순 책장">
        {puzzle.sortedIds.map((_, slotIdx) => {
          const placedId = placed[slotIdx]
          const book = puzzle.books.find((b) => b.wordId === placedId)
          return (
            <div
              key={slotIdx}
              className={`shelf-slot${book ? ' filled' : slotIdx === placed.length ? ' next' : ''}`}
              style={book ? { background: book.color } : undefined}
            >
              <small>{slotIdx + 1}번</small>
              <strong>{book ? book.word : '?'}</strong>
            </div>
          )
        })}
      </div>
      <div className="book-pile">
        {puzzle.books.map((book, idx) => {
          const isPlaced = placed.includes(book.wordId)
          return (
            <button
              key={book.wordId}
              type="button"
              disabled={locked || done || isPlaced}
              className={`shelf-book${isPlaced ? ' placed' : ''}${shakeId === book.wordId ? ' shake' : ''}`}
              style={{ '--book': book.color } as React.CSSProperties}
              aria-label={`${idx + 1}번 책 ${book.word}`}
              onClick={() => pickBook(book.wordId)}
            >
              <small>{idx + 1}</small>
              <strong>{book.word}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
