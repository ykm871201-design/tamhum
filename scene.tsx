import React, { useEffect, useRef } from 'react'
import { paint, spots, icon } from './art'
import { rows } from './data'
import { Dialog } from './ui'
import { readStore } from './logic'
import { Bookmark, BookOpen, Star } from 'lucide-react'
export function Avatar({ i, s = '' }) {
  return <canvas width="64" height="64" aria-hidden="true" ref={(el) => icon(el, i, s)} />
}
export function Scene(props) {
  let el = useRef<HTMLCanvasElement>(null),
    latest = useRef(props)
  latest.current = props
  useEffect(() => {
    let { m, home } = latest.current,
      canvas = el.current,
      x = 200,
      y = 182,
      path = [],
      last = 0,
      frame,
      done = null
    // Four-pixel navigation grid. Interactions end on the near side of the object.
    function go(u, v, cb = null) {
      let bank = m === 0 || Math.floor(m / 3) === 2
      let targets = spots(m)
      let open = (a, b) =>
        a >= 24 &&
        a <= 376 &&
        b <= 208 &&
        (home ? b >= 94 : b >= (bank ? 148 : 88)) &&
        (home || !targets.some(([i, j]) => Math.abs(i - a) < 24 && b <= j + 5 && b > j - 34))
      type Node = [number, number, Node | null]
      let queue: Node[] = [[x, y, null]],
        seen = new Set([x + 400 * y]),
        best = queue[0],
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
        path.unshift(best)
        best = best[2]
      }
      done = cb
    }
    function choose(i) {
      const [a, b] = spots(m)[i]
      go(a, b + 14, () => {
        if (m === 0 && i === 1) {
          for (let j = 0; j < 18; j++) path.push([200 + Math.round(Math.sin(j) * 4), 146 - j * 4])
          done = () => latest.current.pick(i)
        } else latest.current.pick(i)
      })
    }
    function click(e) {
      let b = canvas.getBoundingClientRect(),
        u = ((e.clientX - b.x) * 400) / b.width,
        v = ((e.clientY - b.y) * 220) / b.height
      let i = spots(m).findIndex(([a, b]) => Math.abs(u - a) < 40 && v > b - 59 && v < b + 19)
      if (!home && i >= 0) choose(i)
      else if (!home && u < 65 && (m === 0 ? v < 95 : v > 145)) latest.current.tip()
      else go(u, v, () => latest.current.move?.(x, y))
    }
    function key(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (document.activeElement.tagName === 'INPUT' || document.querySelector('.veil')) return
      if (!home && /^[123]$/.test(e.key)) {
        choose(+e.key - 1)
        return
      }
      let d = { ArrowUp: [0, -16], ArrowDown: [0, 16], ArrowLeft: [-16, 0], ArrowRight: [16, 0] }[
        e.key
      ]
      if (d) {
        e.preventDefault()
        go(x + d[0], y + d[1])
      }
    }
    function loop(time) {
      frame = requestAnimationFrame(loop)
      let p = latest.current
      if (time - last < (p.low ? 49 : 26) || document.hidden) return
      last = time
      if (document.querySelector('.veil')) {
        path = []
        done = null
        if (canvas.dataset.painted) return
      }
      if (path.length) {
        ;[x, y] = path.shift()
        if (!path.length && done) done()
      }
      paint(canvas, m, p.pet, x, y, p.low ? 0 : time, path.length, p.help, p.party, home)
      canvas.dataset.painted = '1'
    }
    delete canvas.dataset.painted
    canvas.onpointerdown = click
    window.addEventListener('keydown', key)
    loop(0)
    return () => {
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(frame)
    }
  }, [props.m, props.home])
  return (
    <canvas
      className="field"
      data-area={Math.floor(props.m / 3)}
      aria-label="왼쪽부터 숫자 1, 2, 3으로 그림 선택"
      width="400"
      height="220"
      ref={el}
    />
  )
}
export function Book({ found, record, start, close, album = false }) {
  let [q, Q] = React.useState(''),
    [cur, C] = React.useState(start)
  let [marks, mark] = React.useState(() => readStore('marks', {}))
  let term = q.trim()
  let list = rows
    .map((r, i) => i)
    .filter(
      (i) =>
        (!album || found[i]) &&
        (!term ||
          rows[i][0].includes(term) ||
          'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[
            Math.floor((rows[i][0].charCodeAt(0) - 44032) / 588)
          ] === term),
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
        {'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('').map((s) => (
          <button key={s} aria-pressed={q === s} onClick={() => Q(q === s ? '' : s)}>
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
            onChange={(e) => Q(e.target.value)}
          />
          <div className="list">
            {list.map((i) => (
              <button
                key={i}
                aria-pressed={i === cur}
                onClick={() => {
                  C(i)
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
              {cur < 15 && <Avatar i={0} s={r[4].split(' ')[+r[5]]} />}
              <h2>{r[0]}</h2>
              <button
                aria-pressed={!!marks[cur]}
                onClick={() => {
                  let a = { ...marks, [cur]: !marks[cur] }
                  mark(a)
                  localStorage.marks = JSON.stringify(a)
                }}
              >
                <Bookmark />
                {marks[cur] ? '책갈피 해제' : '책갈피'}
              </button>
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
