import { Collection, Prize } from './collection'
import { Encounter } from './Encounter'
import { MiniGame } from './MiniGame'
import { route, locate, progress, kind, isMiniGame } from './journey'
import { useState, useEffect, useRef } from 'react'
import { areas, questions, missions, wordIds, seals } from './data'
import { Avatar, Book, Scene } from './scene'
import { MapView, SealPuzzle } from './ui'
import { clock, formatTime, introSlide } from './logic'
import { tone } from './audio'
import { base, modal, useNow } from './shared'
import type { Player, GameRoom, Save } from './types'
import {
  Map,
  Settings,
  BookOpen,
  LibraryBig,
  Star,
  Mail,
  Timer,
  Puzzle,
  UsersRound,
} from 'lucide-react'
export function Game({
  p,
  room: r,
  save,
  error = '',
  sound,
  setSound,
  myId,
}: {
  p: Player
  room: GameRoom
  save: Save
  error?: string
  sound: boolean
  setSound: (value: boolean) => void
  myId?: string
}) {
  const savingRef = useRef(false)
  const course = route(r),
    current = locate(course, p.step),
    completed = p.step >= course.total
  const inMini = !completed && isMiniGame(current.id)
  const inEvent = !completed && current.id >= 10 && current.id <= 14
  const inSpecial = inEvent || inMini
  const showPrize = !!r.plan && !!p.prize && p.prize >= 10 && r.status === 'run'
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  let [book, setBook] = useState<number | null>(null),
    [bad, setMistakes] = useState(0),
    [popup, setPopup] = useState(''),
    [music, setMusic] = useState(!!r.plan),
    [low, setLow] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
    [soloSlide, setSoloSlide] = useState(0)
  let n = useNow(),
    slide = r.owner && r.start ? introSlide(r.start, n) : soloSlide,
    left = clock(r, n),
    found = Object.fromEntries(Object.entries(p.found || {}).filter(([, v]) => v)),
    count = Object.keys(found).length,
    total = r.levels.length * 3,
    step = completed
      ? total
      : inSpecial
        ? 0
        : Math.max(0, r.levels.indexOf(current.id)) * 3 + current.round,
    done = completed,
    a = r.levels[Math.min(Math.floor(step / 3), r.levels.length - 1)],
    m = a * 3 + (step % 3),
    row = missions[m],
    pieces = Math.floor(step / 3)
  let paused = r.status === 'pause' || (!!r.end && left === 0),
    waiting = r.status === 'wait'
  useEffect(() => {
    if (!music || waiting || inSpecial || showPrize || paused || r.mute || done || r.status === 'end')
      return
    let i = 0,
      t = setInterval(
        () => tone([262, 330, 392, 523, 494, 392, 330, 294][i++ % 8] * (1 + a * 0.06), 0.5),
        410,
      )
    return () => clearInterval(t)
  }, [music, waiting, inSpecial, showPrize, a, paused, r.mute, done, r.status])
  useEffect(() => {
    setSoloSlide(0)
    if (r.status !== 'intro' || r.owner) return
    let t = setInterval(() => setSoloSlide((j) => Math.min(3, j + 1)), 5000)
    return () => clearInterval(t)
  }, [r.status, r.owner])
  useEffect(() => {
    setFailed(false)
    setMistakes(0)
    setBook(null)
    setPopup('')
  }, [p.step])
  useEffect(() => {
    if (r.status === 'wait' || r.status === 'intro' || r.status === 'end') {
      setFailed(false)
      setMistakes(0)
      setBook(null)
      setPopup('')
    }
  }, [r.status])
  async function proceed() {
    if (savingRef.current) return
    if (!['piece', 'win'].includes(popup)) {
      setPopup('')
      return
    }
    savingRef.current = true
    setSaving(true)
    setFailed(false)
    try {
      if (await save(r.plan ? progress(p, course) : { step: step + 1 })) setPopup('')
      else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
      savingRef.current = false
    }
  }
  async function win(word: number) {
    if (savingRef.current || paused || r.status !== 'run') return false
    savingRef.current = true
    try {
      return await save(progress(p, course, word))
    } finally {
      savingRef.current = false
    }
  }
  async function winRaw(rawWordId: number) {
    if (savingRef.current || paused || r.status !== 'run') return false
    savingRef.current = true
    try {
      return await save(progress(p, course, undefined, rawWordId))
    } finally {
      savingRef.current = false
    }
  }
  function fx(h: number) {
    if (sound && !r.mute) tone(h)
  }
  function record(i: number) {
    if (!found[i])
      save(r.owner ? { [`found/${i}`]: true as const } : { found: { ...found, [i]: true } })
    fx(622)
  }
  function lookup() {
    let k = r.easy ? wordIds[m] : -1
    if (k >= 0) record(k)
    setBook(k)
  }
  function pick(i: number) {
    if (paused || r.status !== 'run' || done || popup || book !== null) return
    if (i !== +row[5]) {
      setMistakes(bad + 1)
      fx(210)
      if (bad === 2) lookup()
      return
    }
    fx(784)
    setPopup(step % 3 === 2 ? (seals[a] ? 'seal' : 'piece') : 'win')
  }
  let title =
    count >= 30
      ? '황금사전 박사'
      : count >= 15
        ? '낱말 박사'
        : count >= 8
          ? '사전 연구가'
          : count >= 3
            ? '낱말 수집가'
            : '새싹 탐험가'
  let party = Object.entries(r.players ?? {})
    .filter(([uid, o]) => uid !== myId && o.online)
    .map(([, o], i) => ({
      ...o,
      x: o.x ?? 35 + (i % 11) * 32,
      y: o.y ?? 114 + Math.floor(i / 11) * 33,
    }))
  return (
    <main className={inSpecial && !waiting ? 'game special' : 'game'}>
      <header>
        <div className="player">
          <Avatar i={p.pet} />
          <strong>{p.name}</strong>
          <span>
            <Star fill="#ffcb52" />
            {(r.plan ? Object.keys(p.wins ?? {}).length : step) + count}
          </span>
        </div>
        <div className="location">
          {waiting ? r.title : inSpecial ? current.name : areas[a]}
          {!inSpecial && (
            <div className="dots">
              {[0, 1, 2].map((j) => (
                <i
                  key={j}
                  className={done || j < step % 3 ? 'full' : j === step % 3 ? 'here' : ''}
                />
              ))}
            </div>
          )}
        </div>
        <div className="actions">
          {!!(r.end || r.left) && (
            <span>
              <Timer />
              {formatTime(left)}
            </span>
          )}
          <span>
            <Puzzle />
            {r.plan ? p.step + '/' + course.total : pieces + '/' + total / 3}
          </span>
          {r.plan && (
            <button aria-label="펫 도감" onClick={() => setPopup('pets')}>
              <Star />
            </button>
          )}
          <button aria-label="지도" onClick={() => setPopup('map')}>
            <Map />
          </button>
          <button aria-label="설정" onClick={() => setPopup('settings')}>
            <Settings />
          </button>
        </div>
      </header>
      {inMini && !waiting && r.status !== 'intro' && !showPrize ? (
        <MiniGame
          key={current.id + '-' + r.plan?.seed}
          id={current.id}
          round={current.round}
          size={current.size}
          p={p}
          room={r}
          uid={myId ?? p.name}
          sound={sound}
          low={low}
          frozen={paused || r.status !== 'run' || !!popup || book !== null}
          win={winRaw}
          book={() => setBook(-1)}
          album={() => setBook(-2)}
        />
      ) : inEvent && !waiting && r.status !== 'intro' && !showPrize ? (
        <Encounter
          key={current.id + '-' + r.plan?.seed}
          id={current.id}
          round={current.round}
          size={current.size}
          p={p}
          room={r}
          uid={myId ?? p.name}
          sound={sound}
          low={low}
          music={music}
          frozen={paused || r.status !== 'run' || !!popup || book !== null}
          win={win}
          book={() => setBook(-1)}
          album={() => setBook(-2)}
        />
      ) : (
        <div className="stage">
          <Scene
            buddy={p.buddy}
            outfit={p.outfit}
            initialX={waiting ? p.x : undefined}
            initialY={waiting ? p.y : undefined}
            m={waiting ? 1 : m}
            home={waiting || done || r.status === 'intro'}
            pet={p.pet}
            party={waiting ? party : []}
            move={(x, y) => waiting && save({ x, y })}
            pick={pick}
            help={bad >= 4 || r.hint === step}
            mistakes={bad}
            tip={lookup}
            low={low}
          />
          {waiting ? (
            <div className="quest">
              <UsersRound /> {party.length + 1}명이 모였어요. 선생님을 기다려요!
            </div>
          ) : (
            !done &&
            !showPrize &&
            popup !== 'seal' &&
            r.status === 'run' && (
              <div key={bad} className={bad ? 'quest shake' : 'quest'}>
                <Mail />
                {row[3].split(row[0])[0]}
                <button onClick={lookup}>{row[0]}</button>
                {row[3].split(row[0])[1]}
              </div>
            )
          )}
        </div>
      )}
      <footer className={inSpecial && !waiting ? 'event-footer' : ''}>
        <span role="status" key={r.message} className={r.message ? 'notice' : ''}>
          {error ||
            r.message ||
            (waiting
              ? '화면을 눌러 친구들 곁으로 가 봐!'
              : inSpecial
                ? ''
                : [
                    '알맞은 곳을 찾아 눌러 봐!',
                    '편지를 다시 읽어 볼까?',
                    '작은 사전을 펼쳐 볼까?',
                    '뜻과 그림을 살펴봐!',
                    '금빛 표시를 따라가 봐!',
                  ][Math.min(4, bad)])}
        </span>
        <div>
          <button onClick={() => setBook(-2)}>
            <LibraryBig /> 도감 {count}
          </button>
          <button className="primary" onClick={() => setBook(-1)}>
            <BookOpen /> 작은 사전
          </button>
        </div>
      </footer>
      {r.status === 'intro' ? (
        modal(
          <>
            <Avatar i={[0, 1, 2, 6][slide]} />
            <h2>
              {
                [
                  '평화로운 낱말 왕국에 안개가 몰려왔어.',
                  '안개 마법사가 황금사전을 여러 조각으로 나눠 숨겼어!',
                  '친구들이 말뜻을 잊어버렸어. 우리 함께 조각을 찾자!',
                  '낯선 낱말은 마법의 작은 사전에서 찾아봐!',
                ][slide]
              }
            </h2>
            {!r.owner ? (
              <button
                onClick={() => (slide < 3 ? setSoloSlide(slide + 1) : save({ intro: false }))}
              >
                {slide < 3 ? '다음' : a === 0 ? '숲으로 출발' : '과수원으로 출발'}
              </button>
            ) : (
              '잠시 뒤 출발해요'
            )}
            {error && <p role="alert">{error}</p>}
          </>,
          undefined,
          'intro',
        )
      ) : r.status === 'end' ? (
        modal(
          <>
            <h2>어떤 낱말이 어려웠나요?</h2>
            {missions.map(
              ([w], i) =>
                r.levels.includes(Math.floor(i / 3)) && (
                  <button
                    key={w}
                    className={p.vote === wordIds[i] ? 'active' : ''}
                    onClick={() => save({ vote: wordIds[i] })}
                  >
                    {w}
                  </button>
                ),
            )}
            <p>{questions[r.question || 0]}</p>
            <button onClick={() => location.replace(base)}>나가기</button>
            {error && <p role="alert">{error}</p>}
          </>,
          undefined,
          'end',
        )
      ) : paused ? (
        modal(
          <>
            <h2>잠시 탐험을 멈추고 선생님을 바라보세요.</h2>
            {r.message}
          </>,
          undefined,
          'paused',
        )
      ) : showPrize ? (
        <Prize p={p} save={save} low={low} />
      ) : popup === 'pets' ? (
        <Collection p={p} save={save} close={() => setPopup('')} />
      ) : book !== null ? (
        <Book
          key={book}
          found={found}
          start={book}
          album={book === -2}
          record={record}
          close={() => setBook(null)}
        />
      ) : popup === 'seal' ? (
        <SealPuzzle
          key={a}
          area={a}
          solve={() => {
            fx(880)
            setPopup('piece')
          }}
        />
      ) : popup ? (
        modal(
          <>
            {popup === 'settings' ? (
              <>
                <h2>탐험 설정</h2>
                <button onClick={() => setMusic(!music)}>음악 {music ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => setSound(!sound)}>효과음 {sound ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => setLow(!low)}>절전 {low ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => location.replace(base)}>나가기</button>
              </>
            ) : popup === 'map' ? (
              r.plan ? (
                <>
                  <h2>
                    모험 지도 · {p.step}/{course.total}
                  </h2>
                  <ol className="route">
                    {course.stages.map((s) => (
                      <li key={s.id} className={current.id === s.id ? 'current' : ''}>
                        {kind(s.id)} · {s.name}{' '}
                        <b>
                          {Math.max(0, Math.min(s.size, p.step - s.start))}/{s.size}
                        </b>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <MapView areas={areas} levels={r.levels} step={step} />
              )
            ) : (
              <>
                <Avatar i={0} s={popup === 'piece' ? 'chest' : 'key'} />
                <h2>{popup === 'piece' ? '황금사전 조각 획득!' : '미션 성공!'}</h2>
                {row[0]} · {row[1]}
                {popup === 'piece' && (
                  <p className="reward">
                    조각 {pieces + 1}/{r.levels.length}{' '}
                    {p.step + 1 < course.total
                      ? ' · 다음 여정 ' + locate(course, p.step + 1).name
                      : ' · 마지막 조각'}
                  </p>
                )}
                {popup === 'piece' && seals[a] && (
                  <>
                    <p>“{seals[a].sentence.replace('□', seals[a].answer)}”</p>
                    {(a === 9 || r.levels[pieces + 1] === a + 1) && <p>{seals[a].reward}</p>}
                  </>
                )}
                {popup === 'piece' && a === 4 && r.levels[pieces + 1] === 5 && (
                  <p>
                    동굴에서 찾은 편지에 새 지도가 그려져 있어. 2부에서는 낱말로 봉인을 풀어 보자!
                  </p>
                )}
              </>
            )}
            <br />
            {failed && <p role="alert">저장하지 못했어요. 다시 눌러 주세요.</p>}
            {saving && <p role="status">저장하고 있어요…</p>}
            <button className="primary" disabled={saving} onClick={proceed}>
              {popup === 'piece' ? '조각 모으기' : popup === 'win' ? '다음 편지' : '닫기'}
            </button>
          </>,
          ['settings', 'map'].includes(popup) ? () => setPopup('') : undefined,
          popup,
        )
      ) : done ? (
        modal(
          <>
            <div className="finish">★ ★ ★ ★ ★</div>
            <Avatar i={p.pet} />
            <h2>
              {!r.plan || p.rewards?.pet2 ? '황금사전의 수호자' : '모험을 마친 대원'} · {p.name}
            </h2>
            탐험 완료! 미션 {course.total}개 · 낱말 {count}개 · {title}
            <p>모르는 낱말이 나오면 다시 사전을 펼쳐 봐!</p>
            {r.plan && <button onClick={() => setPopup('pets')}>펫과 장비</button>}
            <button onClick={() => setBook(-2)}>내 도감</button>
            <button onClick={() => setBook(-1)}>낱말 더 찾기</button>
            <button onClick={() => location.replace(base)}>처음으로</button>
          </>,
          undefined,
          'complete',
        )
      ) : null}
    </main>
  )
}
