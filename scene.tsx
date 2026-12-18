import { brush } from './sprites'
import React, { useEffect, useRef } from 'react'
import { createScene, spots, icon, type PartyMember } from './art'
import { rows } from './data'
import { Dialog } from './ui'
import { readStore } from './logic'
import { Bookmark, BookOpen, Star } from 'lucide-react'
export const Avatar = React.memo(function Avatar({ i, s = '' }: { i: number; s?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) icon(ref.current, i, s)
  }, [i, s])
  return <canvas width="64" height="64" aria-hidden="true" ref={ref} />
})
interface SceneProps {
  m: number
  home: boolean
  pet: number
  party: PartyMember[]
  move: (x: number, y: number) => void
  pick: (i: number) => void
  help: boolean
  tip: () => void
  low: boolean
  buddy?: number
  outfit?: number
  initialX?: number
  initialY?: number
  mistakes?: number
}
export function Scene(props: SceneProps) {
  const painter = useRef<ReturnType<typeof createScene> | null>(null)
  let el = useRef<HTMLCanvasElement>(null),
    latest = useRef(props)
  latest.current = props
  useEffect(() => {
    const trail: number[][] = []
    const { m, home, initialX, initialY } = latest.current
    const canvas = el.current!
    const tools = brush(canvas.getContext('2d')!)
    const paint = (painter.current ??= createScene(canvas))
    let x = initialX ?? 200,
      y = initialY ?? 182,
      facing = 1,
      hoverSpot = -1,
      lastMistakes = latest.current.mistakes ?? 0,
      missUntil = 0,
      path: [number, number][] = [],
      last = 0,
      frame: number,
      done: (() => void) | null = null
    let moveTimer: number | undefined
    function queueMove() {
      if (!home) return
      window.clearTimeout(moveTimer)
      moveTimer = window.setTimeout(() => latest.current.move(x, y), 180)
    }
    // Four-pixel navigation grid. Interactions end on the near side of the object.
    function go(u: number, v: number, cb: (() => void) | null = null) {
      let bank = m === 0 || Math.floor(m / 3) === 2
      let targets = spots(m)
      let open = (a: number, b: number) =>
        a >= 24 &&
        a <= 376 &&
        b <= 208 &&
        (home ? b >= 94 : b >= (bank ? 148 : 88)) &&
        (home || !targets.some(([i, j]) => Math.abs(i - a) < 24 && b <= j + 5 && b > j - 34))
      if (!home && bank && y < 148) {
        x = 200
        y = 182
      }
      type Node = [number, number, Node | null]
      let queue: Node[] = [[x, y, null]],
        seen = new Set([x + 400 * y]),
        best: Node | null = queue[0],
        dist = Infinity
      for (let z = 0; z < queue.length; z++) {
        let node = queue[z],
          [a, b] = node,
          d = (u - a) ** 2 + (v - b) ** 2
        if (d < dist) {
          dist = d
          best = node
          if (d < 8) break
        }
        for (let [i, j] of [
          [4, 0],
          [-4, 0],
          [0, 4],
          [0, -4],
        ]) {
          let k = a + i + 400 * (b + j)
          if (open(a + i, b + j) && !seen.has(k)) {
            seen.add(k)
            queue.push([a + i, b + j, node])
          }
        }
      }
      path = []
      while (best) {
        path.unshift([best[0], best[1]])
        best = best[2]
      }
      done = cb
    }
    function choose(i: number) {
      const [a, b] = spots(m)[i]
      go(a, b + 14, () => {
        if (m === 0 && i === 1) {
          for (let j = 0; j < 18; j++) path.push([200 + Math.round(Math.sin(j) * 4), 146 - j * 4])
          done = () => latest.current.pick(i)
        } else latest.current.pick(i)
      })
    }
    function hitSpot(clientX: number, clientY: number) {
      let b = canvas.getBoundingClientRect(),
        u = ((clientX - b.x) * 400) / b.width,
        v = ((clientY - b.y) * 220) / b.height
      return {
        u,
        v,
        i: spots(m).findIndex(([a, y0]) => Math.abs(u - a) < 40 && v > y0 - 59 && v < y0 + 19),
      }
    }
    function click(e: PointerEvent) {
      const { u, v, i } = hitSpot(e.clientX, e.clientY)
      if (!home && i >= 0) choose(i)
      else if (!home && u < 65 && (m === 0 ? v < 95 : v > 145)) latest.current.tip()
      else go(u, v, () => latest.current.move?.(x, y))
    }
    function pointerMove(e: PointerEvent) {
      if (home || e.pointerType === 'touch') {
        hoverSpot = -1
        return
      }
      hoverSpot = hitSpot(e.clientX, e.clientY).i
    }
    function pointerLeave() {
      hoverSpot = -1
    }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '') ||
        document.querySelector('.veil')
      )
        return
      if (!home && !e.repeat && /^[123]$/.test(e.key)) {
        choose(+e.key - 1)
        return
      }
      let d = { ArrowUp: [0, -16], ArrowDown: [0, 16], ArrowLeft: [-16, 0], ArrowRight: [16, 0] }[
        e.key
      ]
      if (d) {
        e.preventDefault()
        go(x + d[0], y + d[1], queueMove)
      }
    }
    function loop(time: number) {
      frame = requestAnimationFrame(loop)
      let p = latest.current
      if (time - last < (p.low ? 49 : 26) || document.hidden) return
      last = time
      if (document.querySelector('.veil')) {
        path = []
        done = null
        if (!home && m === 0 && y < 148) {
          x = 200
          y = 182
        }
        if (canvas.dataset.painted) return
      }
      if (path.length) {
        const [nx, ny] = path.shift()!
        if (nx !== x) facing = nx < x ? -1 : 1
        x = nx
        y = ny
        if (!path.length && done) {
          const cb = done
          done = null
          cb()
        }
      }
      const curMistakes = p.mistakes ?? 0
      if (curMistakes > lastMistakes) missUntil = time + 520
      lastMistakes = curMistakes
      const missFlash = !p.low && missUntil > time ? (missUntil - time) / 520 : 0
      paint(
        m,
        p.pet,
        x,
        y,
        p.low ? 0 : time,
        path.length,
        p.help,
        p.party,
        home,
        facing,
        hoverSpot,
        missFlash,
      )
      if (!home) {
        trail.push([x, y])
        if (trail.length > (p.low ? 6 : 11)) trail.shift()
        const [u, v] = trail[0]
        const t = p.low ? 0 : time / 1000
        const ctx = canvas.getContext('2d')!
        ctx.save()
        ctx.scale(2, 2)
        if (p.buddy !== undefined && p.buddy >= 0)
          tools.at(u + (u < 38 ? 19 : -19), v + 3 + Math.sin(t * 4) * 2, 0.34, () =>
            tools.monster(p.buddy!, t),
          )
        if (p.outfit !== undefined) {
          ctx.save()
          ctx.translate(Math.round(x), Math.round(y))
          ctx.scale(1.14 * facing, 1.14)
          tools.outfit(p.outfit!)
          ctx.restore()
        }
        ctx.restore()
      }
      canvas.dataset.painted = '1'
    }
    delete canvas.dataset.painted
    canvas.onpointerdown = click
    canvas.onpointermove = pointerMove
    canvas.onpointerleave = pointerLeave
    window.addEventListener('keydown', key)
    loop(0)
    return () => {
      window.removeEventListener('keydown', key)
      canvas.onpointerdown = null
      canvas.onpointermove = null
      canvas.onpointerleave = null
      window.clearTimeout(moveTimer)
      cancelAnimationFrame(frame)
    }
  }, [props.m, props.home])
  return (
    <canvas
      className="field"
      data-area={Math.floor(props.m / 3)}
      aria-label="왼쪽부터 숫자 1, 2, 3으로 그림 선택"
      width="800"
      height="440"
      ref={el}
    />
  )
}
function initials(word: string) {
  return Array.from(
    word,
    (ch) =>
      'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0) - 44032) / 588)] ?? ch,
  ).join('')
}
export function Book({
  found,
  record,
  start,
  close,
  album = false,
}: {
  found: Record<string, boolean>
  record: (index: number) => void
  start: number
  close: () => void
  album?: boolean
}) {
  let [q, setQuery] = React.useState(''),
    [cur, setCurrent] = React.useState(start)
  let [marks, mark] = React.useState(() => readStore<Record<string, boolean>>('marks', {}))
  const [failed, setFailed] = React.useState(false)
  let term = q.trim()
  let list = rows
    .map((r, i) => i)
    .filter(
      (i) =>
        (!album || found[i]) &&
        (!term || rows[i][0].includes(term) || initials(rows[i][0]).startsWith(term)),
    )
    .sort(
      (a, b) =>
        Number(!!marks[b]) - Number(!!marks[a]) || rows[a][0].localeCompare(rows[b][0], 'ko'),
    )
  let r = rows[cur]
  return (
    <Dialog kind="book" label={album ? '나의 낱말 도감' : '마법의 작은 사전'} close={close}>
      <h2>
        <BookOpen /> {album ? '나의 낱말 도감' : '마법의 작은 사전'}{' '}
        <small>
          {Object.keys(found).length}/{rows.length}
        </small>
      </h2>
      <div className="letters">
        {'ㄱㄴㄷㄹㅁㅂㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.split('').map((s) => (
          <button key={s} aria-pressed={q === s} onClick={() => setQuery(q === s ? '' : s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="pages">
        <div>
          <input
            type="search"
            aria-label="낱말 찾기"
            placeholder="낱말 찾기"
            value={q}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="list">
            {list.map((i) => (
              <button
                key={i}
                aria-pressed={i === cur}
                onClick={() => {
                  setCurrent(i)
                  record(i)
                }}
              >
                {found[i] && <Star />}
                {rows[i][0]}
                {marks[i] && <Bookmark />}
              </button>
            ))}
            {!list.length && (
              <p>{album && !term ? '작은 사전에서 낱말을 찾아 봐!' : '찾는 낱말이 없어.'}</p>
            )}
          </div>
        </div>
        <article>
          {r ? (
            <>
              {r[4] && <Avatar i={0} s={r[4].split(' ')[+r[5]]} />}
              <h2>{r[0]}</h2>
              <button
                aria-pressed={!!marks[cur]}
                onClick={() => {
                  let a = { ...marks, [cur]: !marks[cur] }
                  try {
                    localStorage.setItem('marks', JSON.stringify(a))
                    mark(a)
                    setFailed(false)
                  } catch {
                    setFailed(true)
                  }
                }}
              >
                <Bookmark />
                {marks[cur] ? '책갈피 해제' : '책갈피'}
              </button>
              {failed && <p role="alert">책갈피를 저장하지 못했어요.</p>}
              <p>{r[1]}</p>
              <hr />
              <small>예문</small> {r[2]}
            </>
          ) : (
            <>
              <BookOpen />
              <p>궁금한 낱말을 골라 봐.</p>
            </>
          )}
        </article>
      </div>
    </Dialog>
  )
}
