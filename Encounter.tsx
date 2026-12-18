import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { missions } from './data'
import { createWorld, destinations, type Animation, type XY } from './world'
import { challenge, isParcel, parcels, parcelNames, destination, stageNames } from './journey'
import type { GameRoom, Player } from './types'
import { tone } from './audio'
import { Badge } from './collection'
import { Mail, BookOpen, LibraryBig } from 'lucide-react'
type Props = {
  p: Player
  room: GameRoom
  id: number
  round: number
  size: number
  uid: string
  low: boolean
  music: boolean
  sound: boolean
  frozen: boolean
  win: (word: number) => Promise<boolean>
  book: () => void
  album: () => void
}
const story: Record<number, string[]> = {
  10: ['잠깐! 풀숲이 흔들려!', '먹깨비가 낱말을 삼켰어! 뜻을 보고 마법을 골라 줘.'],
  11: ['탐험대원님! 산골에 배달할 편지가 왔어요.', '가방에서 물건을 끌어 주소에 놓아 주세요!'],
  12: ['앗! 문어가 편지에 먹물을 뿜었어!', '문장에 어울리는 낱말로 먹물을 지워 줘.'],
  13: ['비밀의 섬에서 급한 주문이 들어왔어요!', '갈림길과 개울을 잘 보고 배달해 주세요.'],
  14: ['조각이 모인 순간 안개 마법사가 나타났어!', '다섯 보호막을 풀어 황금사전을 되찾자!'],
}
export function Encounter(props: Props) {
  const { p, room, id, round, size, uid, low, music, sound, frozen, book } = props
  const delivery = isParcel(id),
    boss = id === 14
  const { target, cards, type, prompt, word, meaning, sentence } = challenge(room, id, round, uid)
  const [sender, letter, item, goal, parcelWord] = parcels[(id === 13 ? 6 : 0) + (round % 6)]
  const drop = delivery || type === 4
  const [intro, setIntro] = useState(round === 0 ? 0 : 2),
    [bad, mistakes] = useState(0),
    [note, feedback] = useState('')
  const [selected, select] = useState(false),
    [hover, setHover] = useState(-1),
    [drag, setDrag] = useState<XY | null>(null)
  const [action, setAction] = useState<Animation | null>(null),
    [error, failed] = useState(false)
  const field = useRef<HTMLCanvasElement>(null),
    live = useRef(props),
    lock = useRef(false)
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null)
  live.current = props
  const showing = intro < 2,
    parcel = delivery ? parcelNames.indexOf(item) : 6
  const choosing = useRef(false)
  const time = useRef(0),
    entry = useRef(0)
  const state = useRef({ action, selected, hover, word, parcel, showing })
  state.current = { action, selected, hover, word, parcel, showing }
  const blocked = frozen || showing || !!action
  function chime(hz: number) {
    if (sound && !room.mute) tone(hz, 0.18)
  }
  useEffect(() => {
    choosing.current = false
    lock.current = false
    mistakes(0)
    feedback('')
    setAction(null)
    failed(false)
    select(false)
    setDrag(null)
    setHover(-1)
  }, [round])
  useEffect(() => {
    if (frozen) {
      select(false)
      pointer.current = null
      setDrag(null)
      setHover(-1)
      return
    }
    if (showing) {
      const timer = setTimeout(() => setIntro((i) => Math.min(i + 1, 2)), low ? 900 : 1550)
      return () => clearTimeout(timer)
    }
    if (!music || room.mute) return
    const notes = boss
      ? [196, 294, 392, 370, 294, 466, 392, 294]
      : delivery
        ? [392, 523, 659, 784, 659, 523, 440, 523]
        : [294, 440, 587, 523, 440, 349, 392, 440]
    let i = 0
    const timer = setInterval(
      () => tone(notes[i++ % notes.length], 0.23),
      boss ? 214 : delivery ? 325 : 256,
    )
    return () => clearInterval(timer)
  }, [intro, frozen, low, music, room.mute, id])
  async function commit() {
    if (lock.current) return
    lock.current = true
    failed(false)
    const ok = await live.current.win(delivery ? parcelWord : target)
    if (!ok) {
      failed(true)
      lock.current = false
    }
  }
  const finish = useRef(() => {})
  finish.current = () => {
    if (action?.right) {
      void commit()
      return
    }
    if (!action) return
    const wrong = destination(id === 13, action.choice)
    const count = bad + 1
    mistakes(count)
    feedback(
      delivery
        ? id === 11 && action.choice % 3 !== goal % 3
          ? [
              '여긴 집이야. 이웃에게 물어볼까?',
              '돌탑이 택배를 받을 수 있을까?',
              '나무에 걸어 두면 새가 가져갈걸?',
            ][action.choice % 3]
          : '여기는 ' + wrong + '야! 편지를 다시 읽어 줄래?'
        : count >= 3
          ? word + ' · ' + meaning
          : '앗, 마법이 연기가 됐어! 사전을 펼쳐 볼까?',
    )
    setAction(null)
    select(false)
    lock.current = false
    choosing.current = false
  }
  useEffect(() => {
    const draw = createWorld(field.current!, id)
    let frame = 0,
      last = 0,
      painted = false,
      finished: Animation | null = null
    function loop(now: number) {
      frame = requestAnimationFrame(loop)
      const cur = live.current,
        s = state.current
      if (cur.frozen || document.hidden) {
        last = now
        if (painted) return
      }
      if (painted && now - last < (cur.low ? 48 : 30)) return
      if (!cur.frozen && !document.hidden) time.current += Math.min(85, now - last)
      last = now
      painted = true
      draw(time.current, {
        p: cur.p,
        low: cur.low,
        intro: s.showing && !cur.low ? Math.max(0, 1 - time.current / 1550) : 0,
        anim: s.action,
        word: s.word,
        parcel: s.parcel,
        customer: [0, 2, 4, 1, 5, 6][cur.round % 6],
        round: cur.round,
        selected: s.selected,
        finalDrop: id === 14 && cur.round === 4,
        hover: s.hover,
      })
      const a = s.action
      if (a && a !== finished) {
        if (a.right && time.current - a.start > a.duration * 0.55 && entry.current !== a.start) {
          entry.current = a.start
          if (cur.sound && !cur.room.mute) tone(880, 0.22)
        }
        if (time.current - a.start >= a.duration) {
          finished = a
          finish.current()
        }
      }
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [id])
  function choose(i: number) {
    if (blocked || choosing.current || i < 0) return
    if (drop && !selected && !pointer.current) {
      feedback('먼저 가방의 물건을 눌러 줘!')
      return
    }
    choosing.current = true
    const right = delivery ? goal === i : cards[i] === target
    chime(right ? 523 : 174)
    feedback('')
    setAction({
      choice: i,
      right,
      start: time.current,
      duration: low ? 700 : delivery ? 1480 : right ? 1390 : 930,
    })
    lock.current = false
  }
  const chooseRef = useRef(choose)
  chooseRef.current = choose
  const keyMeta = useRef({ blocked, drop, id })
  keyMeta.current = { blocked, drop, id }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const { blocked: isBlocked, drop: isDrop, id: eventId } = keyMeta.current
      if (
        isBlocked ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]')
      )
        return
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= (isDrop ? destinations(eventId).length : 3))
        chooseRef.current(Number(e.key) - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  function find(x: number, y: number) {
    const b = field.current!.getBoundingClientRect()
    if (x < b.left || x > b.right || y < b.top || y > b.bottom) return -1
    const u = (480 * (x - b.left)) / b.width,
      v = (222 * (y - b.top)) / b.height
    let index = -1,
      min = Infinity
    destinations(id).forEach(([a, b], i) => {
      const d = Math.hypot(u - a, v - b + 18)
      if (d < (delivery ? 38 : 54) && d < min) {
        min = d
        index = i
      }
    })
    return index
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (blocked || pointer.current || e.button !== 0) return
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    select(true)
    feedback('')
    chime(392)
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (pointer.current?.id !== e.pointerId) return
    setDrag([e.clientX, e.clientY])
    setHover(find(e.clientX, e.clientY))
  }
  function cancel() {
    pointer.current = null
    setDrag(null)
    setHover(-1)
  }
  function end(e: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current
    if (!start || start.id !== e.pointerId) return
    const i = find(e.clientX, e.clientY)
    if (i >= 0) choose(i)
    else if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) {
      feedback('물건을 가방에 돌려놓았어. 다시 골라 봐!')
      select(false)
    }
    cancel()
  }
  const correct = action?.right
  const remain = size - round
  const labels = delivery
    ? destinations(id).map((_, i) => destination(id === 13, i))
    : cards.map((n) => missions[n][0])
  const gauge = delivery ? '배달' : boss ? '보호막' : '체력'
  return (
    <section className={'encounter e' + id + (frozen ? ' frozen' : '')} aria-label={stageNames[id]}>
      <div className="event-top">
        <span>
          {delivery ? (
            <>
              <Mail /> {sender}의 주문서 · {round}/{size} 완료
            </>
          ) : (
            <>
              마법 에너지 <b>{['불꽃', '얼음', '번개', '별빛'][round % 4]}</b>
            </>
          )}
        </span>
        <div>
          {gauge}{' '}
          <span className="gauge">
            {Array.from({ length: size }, (_, i) => (
              <i
                key={i}
                className={i >= remain ? 'empty' : i === remain - 1 && correct ? 'breaking' : ''}
              />
            ))}
          </span>{' '}
          {remain} {delivery ? '건 남음' : boss ? '개 남음' : '낱말'}
        </div>
      </div>
      {delivery && <div className="order">{letter}</div>}
      <div className="world">
        <canvas ref={field} width="960" height="444" aria-label={stageNames[id] + ' 장면'} />
        {drop &&
          destinations(id).map(([x, y], i) => (
            <button
              type="button"
              aria-label={labels[i]}
              disabled={blocked}
              key={i}
              style={{ left: x / 4.8 + '%', top: (y - 18) / 2.22 + '%' }}
              className={'target ' + (delivery ? '' : 'relic ') + (hover === i ? 'over' : '')}
              onClick={() => choose(i)}
            >
              {!delivery && <Badge name="picture" index={cards[i]} />}
              <small>{i + 1}</small>
            </button>
          ))}
        {showing && (
          <button className="arrival" onClick={() => setIntro((i) => i + 1)}>
            {story[id][intro]} <small>▶</small>
          </button>
        )}
        {correct && delivery && <strong className="stamp">배달 완료</strong>}
        {correct && !delivery && <span className="flying-word">{word}</span>}
        {correct && !drop && (
          <span className="spell-card" style={{ left: action.choice * 32 + 18 + '%' }}>
            {word}
          </span>
        )}
      </div>
      <div className="commands">
        <div className="riddle" role="status">
          {error ? (
            <button onClick={commit}>저장 실패 · 다시 저장</button>
          ) : showing ? (
            '이야기를 누르면 빠르게 넘길 수 있어요.'
          ) : (
            note ||
            (delivery ? (
              correct ? (
                '내가 기다리던 ' + item + '! 고마워!'
              ) : selected ? (
                '배달할 곳에 놓아 줘!'
              ) : (
                '물건을 끌거나 누른 뒤 목적지를 골라 줘.'
              )
            ) : type === 2 ? (
              correct ? (
                sentence
              ) : (
                <>
                  {prompt.split('▰')[0]}
                  <span className="inkspot">?</span>
                  {prompt.split('▰')[1]}
                </>
              )
            ) : (
              prompt
            ))
          )}
        </div>
        <div className="card-row">
          {drop ? (
            <>
              <button
                disabled={blocked}
                className="package"
                aria-label={itemName()}
                aria-pressed={selected}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={() => {
                  cancel()
                  select(false)
                }}
                onLostPointerCapture={cancel}
                onClick={(e) => {
                  if (e.detail === 0) select(true)
                }}
              >
                <Badge name="parcel" index={parcel} />
                {itemName()}
              </button>
              {delivery && (
                <button onClick={() => feedback(letter)}>
                  <Mail /> 요청서 다시 보기
                </button>
              )}
            </>
          ) : (
            cards.map((n, i) => (
              <button
                disabled={blocked}
                key={i}
                className={'spell ' + (action?.choice === i ? (correct ? 'cast' : 'shake') : '')}
                onClick={() => choose(i)}
              >
                <small>{i + 1}</small>
                {type === 3 ? <Badge name="picture" index={n} /> : missions[n][type === 1 ? 1 : 0]}
              </button>
            ))
          )}
          <button
            className="event-album"
            aria-label={'도감 ' + Object.values(p.found ?? {}).filter(Boolean).length}
            onClick={props.album}
          >
            <LibraryBig />
            <small>도감</small>
          </button>
          <button
            className={'lexicon ' + (bad >= 2 ? 'flash' : '')}
            aria-label="작은 사전"
            onClick={book}
          >
            <BookOpen />
            <small>작은 사전</small>
          </button>
        </div>
      </div>
      {drag && (
        <div className="ghost" style={{ left: drag[0], top: drag[1] - 52 }}>
          <Badge name="parcel" index={parcel} />
        </div>
      )}
    </section>
  )
  function itemName() {
    return parcelNames[parcel]
  }
}
