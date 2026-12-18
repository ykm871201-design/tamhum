import React, { useEffect, useState as state } from 'react'
import { createRoot } from 'react-dom/client'
import QR from 'qrcode'
import { rows, areas, pets, questions, allLevels, chapters, missions, wordIds, seals } from './data'
import { Avatar, Book, Scene } from './scene'
import { joinRoom, login, live, read, watch, write } from './sync'
import { Home, Dialog, MapView, SealPuzzle } from './ui'
import { clock, formatTime, loadSolo, toggleRun, validRoom } from './logic'
import {
  Map,
  Settings,
  BookOpen,
  LibraryBig,
  Star,
  Mail,
  Timer,
  Puzzle,
  Check,
  UsersRound,
} from 'lucide-react'
import '@fontsource/jua/korean.css'
import '@fontsource/jua/latin.css'
import './style.css'

const query = new URLSearchParams(location.search).get('room'),
  base = location.href.split('?')[0]
let audio: AudioContext
function tone(hz, d = 0.13) {
  if (!audio) return
  let osc = audio.createOscillator(),
    g = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.value = hz
  osc.connect(g)
  g.connect(audio.destination)
  g.gain.setValueAtTime(0.065, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d)
  osc.start()
  osc.stop(audio.currentTime + d)
}
document.addEventListener(
  'click',
  () => {
    if (window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume()
    }
  },
  true,
)
function useNow() {
  let [n, N] = state(Date.now())
  useEffect(() => {
    let t = setInterval(() => N(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return n
}
function modal(children, close?: () => void) {
  return <Dialog close={close}>{children}</Dialog>
}
function App() {
  let [screen, S] = state(query ? 'join' : 'home'),
    [code, C] = state(query || ''),
    [id, I] = state(''),
    [room, R] = state<any>(),
    [pet, P] = state(0),
    [name, N] = state(''),
    [err, E] = state(''),
    [busy, B] = state(false)
  let [secondHalf, setSecondHalf] = state(false)
  let [solo, L] = state(loadSolo),
    [sound, H] = state(true),
    [options, O] = state<any>({
      title: '우리 반 낱말 탐험대',
      minutes: 40,
      groups: 0,
      easy: true,
      levels: allLevels,
    })
  function navigate(next) {
    if (sound) tone(523)
    S(next)
    E('')
  }
  let teacher = screen === 'admin'
  function error() {
    E('연결을 확인해 주세요. 방이 닫혔거나 접근 권한이 없어요.')
  }
  useEffect(() => {
    if (!id) return
    return watch(
      code,
      id,
      teacher,
      (r) => {
        if (!r || (!teacher && !r.players?.[id])) {
          location.replace(base)
          return
        }
        if (!validRoom(r)) {
          R(null)
          error()
          return
        }
        R(r)
        E('')
      },
      error,
    )
  }, [code, id, teacher])
  async function enter(host = false, resume = false) {
    B(true)
    E('')
    try {
      if (screen === 'solo') {
        let p = resume
          ? solo
          : {
              name: name.trim() || '탐험가',
              pet,
              step: 0,
              found: {},
              intro: true,
              secondHalf,
              easy: options.easy,
            }
        localStorage.solo = JSON.stringify(p)
        L(p)
        S('play')
        return
      }
      let uid = await login(host),
        key =
          host && !resume
            ? String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
            : resume
              ? localStorage.lastRoom
              : code.trim()
      if (!/^\d{6}$/.test(key)) throw Error()
      if (host) {
        let r = await read(key)
        if (resume) {
          if (!validRoom(r) || r.owner !== uid) throw Error()
        } else {
          if (r) throw Error()
          await write(
            key,
            '',
            { ...options, title: options.title.trim(), owner: uid, status: 'wait', locked: false },
            true,
          )
          localStorage.lastRoom = key
        }
      } else await joinRoom(key, uid, name.trim(), pet)
      C(key)
      I(uid)
      S(host ? 'admin' : 'student')
    } catch (e) {
      E(
        host
          ? '로그인 또는 방 생성을 확인해 주세요.'
          : '방 번호와 별명, 입장 잠금을 확인해 주세요. 교사와 학생은 별도 브라우저 프로필을 사용해 주세요.',
      )
    } finally {
      B(false)
    }
  }
  if (screen === 'play')
    return (
      <Game
        sound={sound}
        H={H}
        p={solo}
        room={{
          levels: solo.secondHalf ? chapters[1] : allLevels,
          status: solo.intro ? 'intro' : 'run',
          easy: solo.easy ?? options.easy,
        }}
        save={(o) =>
          L((p) => {
            let a = { ...p, ...o }
            localStorage.solo = JSON.stringify(a)
            return a
          })
        }
      />
    )
  if (id && !room)
    return (
      <main className="landing">
        {modal(
          <>
            <h2>{err || '탐험대에 연결하고 있어요…'}</h2>
            <button onClick={() => location.replace(base)}>처음으로</button>
          </>,
        )}
      </main>
    )
  if (id && room)
    return teacher ? (
      <Board r={room} code={code} />
    ) : (
      <Game
        sound={sound}
        H={H}
        p={room.players[id]}
        room={room}
        save={(o) => write(code, 'players/' + id, o).catch(error)}
        error={err}
      />
    )
  let choices = (
    <>
      <input
        aria-label="번호 또는 별명"
        maxLength={12}
        placeholder="번호 또는 별명"
        value={name}
        onChange={(e) => N(e.target.value)}
      />
      <div className="pets">
        {pets.map((n, i) => (
          <button
            key={n}
            aria-pressed={pet === i}
            className={pet === i ? 'active' : ''}
            onClick={() => P(i)}
          >
            <Avatar i={i} />
            {n}
            {pet === i && <Check />}
          </button>
        ))}
      </div>
    </>
  )
  let easy = (
    <label>
      <input
        type="checkbox"
        checked={options.easy}
        onChange={() => O({ ...options, easy: !options.easy })}
      />{' '}
      낱말 터치로 바로 찾기
    </label>
  )
  return (
    <main className="landing">
      <Home
        navigate={navigate}
        sound={sound}
        toggle={() => {
          if (!sound) tone(622)
          H(!sound)
        }}
      />
      {screen !== 'home' &&
        modal(
          <>
            {screen === 'host' ? (
              <>
                <h2>탐험대 만들기</h2>
                {!live && <p>기기 내 시연 모드 · 같은 브라우저의 다른 탭에서만 참여 가능</p>}
                <input
                  aria-label="탐험대 이름"
                  maxLength={32}
                  value={options.title}
                  onChange={(e) => O({ ...options, title: e.target.value })}
                />
                <select
                  aria-label="수업 시간"
                  value={options.minutes}
                  onChange={(e) => O({ ...options, minutes: +e.target.value })}
                >
                  {[0, 10, 15, 20, 25, 30, 40, 50, 60].map((i) => (
                    <option value={i} key={i}>
                      {i ? i + '분' : '시간 제한 없음'}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="모둠 수"
                  value={options.groups}
                  onChange={(e) => O({ ...options, groups: +e.target.value })}
                >
                  {[0, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <option value={i} key={i}>
                      {i ? i + '모둠' : '개인전'}
                    </option>
                  ))}
                </select>
                <br />
                <div className="courses">
                  {[allLevels, ...chapters].map((levels, i) => (
                    <button key={i} onClick={() => O({ ...options, levels })}>
                      {['전체 선택', '1부 선택', '2부 선택'][i]}
                    </button>
                  ))}
                </div>
                <strong>
                  지역 {options.levels.length}곳 · 미션 {options.levels.length * 3}개
                </strong>
                <div className="zone-select">
                  {areas.map((a, i) => (
                    <button
                      key={i}
                      aria-pressed={options.levels.includes(i)}
                      className={options.levels.includes(i) ? 'active' : ''}
                      onClick={() =>
                        O({
                          ...options,
                          levels: options.levels.includes(i)
                            ? options.levels.filter((j) => j !== i)
                            : [...options.levels, i].sort((a, b) => a - b),
                        })
                      }
                    >
                      {i + 1}. {a}
                    </button>
                  ))}
                </div>
                {easy}
                <br />
                <button
                  disabled={busy || !options.levels.length || !options.title.trim()}
                  className="primary"
                  onClick={() => enter(true)}
                >
                  방 만들기
                </button>
                {localStorage.lastRoom && (
                  <button disabled={busy} onClick={() => enter(true, true)}>
                    최근 방 열기
                  </button>
                )}
              </>
            ) : (
              <>
                <h2>{screen === 'join' ? '우리 반 탐험대 입장' : '나의 탐험대원'}</h2>
                {screen === 'join' ? (
                  <input
                    aria-label="참여 코드"
                    placeholder="참여 코드 6자리"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => C(e.target.value.replace(/\D/g, ''))}
                  />
                ) : (
                  <>
                    <div className="courses">
                      <button aria-pressed={!secondHalf} onClick={() => setSecondHalf(false)}>
                        전체 탐험 · 30개
                      </button>
                      <button aria-pressed={secondHalf} onClick={() => setSecondHalf(true)}>
                        2부부터 · 15개
                      </button>
                    </div>
                    {easy}
                  </>
                )}
                {choices}
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => {
                    if (
                      screen !== 'solo' ||
                      !solo ||
                      confirm('저장된 탐험을 지우고 새로 시작할까요?')
                    )
                      enter()
                  }}
                >
                  {screen === 'solo' ? '새 탐험' : '입장하기'}
                </button>
                {screen === 'solo' && solo && (
                  <>
                    <button onClick={() => enter(false, true)}>이어하기</button>
                    <p>
                      저장된 탐험 · {solo.name} · {solo.step}/{solo.secondHalf ? 15 : 30}
                    </p>
                  </>
                )}
              </>
            )}
            {err && <p role="alert">{err}</p>}
          </>,
          busy ? undefined : () => navigate('home'),
        )}
    </main>
  )
}
function Game({ p, room: r, save, error = '', sound, H }) {
  let [book, D] = state<number | null>(null),
    [bad, F] = state(0),
    [popup, M] = state(''),
    [music, A] = state(false),
    [low, U] = state(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
    [slide, T] = state(0)
  let n = useNow(),
    left = clock(r, n),
    found = Object.fromEntries(Object.entries(p.found || {}).filter(([, v]) => v)),
    count = Object.keys(found).length,
    total = r.levels.length * 3,
    step = Math.min(p.step, total),
    done = step >= total,
    a = r.levels[Math.min(Math.floor(step / 3), r.levels.length - 1)],
    m = a * 3 + (step % 3),
    row = missions[m],
    pieces = Math.floor(step / 3)
  let paused = r.status === 'pause' || (r.end && left === 0),
    waiting = r.status === 'wait'
  useEffect(() => {
    if (!music || paused || r.mute || done || r.status === 'end') return
    let i = 0,
      t = setInterval(
        () => tone([262, 330, 392, 523, 494, 392, 330, 294][i++ % 8] * (1 + a * 0.06), 0.5),
        410,
      )
    return () => clearInterval(t)
  }, [music, a, paused, r.mute, done, r.status])
  useEffect(() => {
    T(0)
    if (r.status !== 'intro') return
    let t = setInterval(() => T((j) => Math.min(3, j + 1)), 5000)
    return () => clearInterval(t)
  }, [r.status])
  useEffect(() => {
    F(0)
    D(null)
    M('')
  }, [step, r.status])
  function fx(h) {
    if (sound && !r.mute) tone(h)
  }
  function record(i) {
    if (!found[i]) save(r.owner ? { ['found/' + i]: true } : { found: { ...found, [i]: true } })
    fx(622)
  }
  function lookup() {
    let k = r.easy ? wordIds[m] : -1
    if (k >= 0) record(k)
    D(k)
  }
  function pick(i) {
    if (paused || r.status !== 'run' || done || popup || book !== null) return
    if (i !== +row[5]) {
      F(bad + 1)
      fx(210)
      if (bad === 2) lookup()
      return
    }
    fx(784)
    M(step % 3 === 2 ? (seals[a] ? 'seal' : 'piece') : 'win')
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
  let party = Object.values<any>(r.players || {})
    .filter((o) => o !== p && o.online)
    .map((o, i) => ({
      ...o,
      x: o.x || 35 + (i % 11) * 32,
      y: o.y || 114 + Math.floor(i / 11) * 33,
    }))
  return (
    <main className="game">
      <header>
        <div className="player">
          <Avatar i={p.pet} />
          <strong>{p.name}</strong>
          <span>
            <Star fill="#ffcb52" />
            {step + count}
          </span>
        </div>
        <div className="location">
          {waiting ? r.title : areas[a]}
          <div className="dots">
            {[0, 1, 2].map((j) => (
              <i key={j} className={done || j < step % 3 ? 'full' : j === step % 3 ? 'here' : ''} />
            ))}
          </div>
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
            {pieces}/{total / 3}
          </span>
          <button aria-label="지도" onClick={() => M('map')}>
            <Map />
          </button>
          <button aria-label="설정" onClick={() => M('settings')}>
            <Settings />
          </button>
        </div>
      </header>
      <div className="stage">
        <Scene
          m={waiting ? 1 : m}
          home={waiting || done || r.status === 'intro'}
          pet={p.pet}
          party={waiting ? party : []}
          move={(x, y) => waiting && save({ x, y })}
          pick={pick}
          help={bad >= 4 || r.hint === step}
          tip={lookup}
          low={low}
        />
        {waiting ? (
          <div className="quest">
            <UsersRound /> {party.length + 1}명이 모였어요. 선생님을 기다려요!
          </div>
        ) : (
          !done &&
          popup !== 'seal' &&
          r.status === 'run' && (
            <div className="quest">
              <Mail />
              {row[3].split(row[0])[0]}
              <button onClick={lookup}>{row[0]}</button>
              {row[3].split(row[0])[1]}
            </div>
          )
        )}
      </div>
      <footer>
        <span role="status">
          {error ||
            r.message ||
            (waiting
              ? '화면을 눌러 친구들 곁으로 가 봐!'
              : [
                  '알맞은 곳을 찾아 눌러 봐!',
                  '편지를 다시 읽어 볼까?',
                  '작은 사전을 펼쳐 볼까?',
                  '뜻과 그림을 살펴봐!',
                  '금빛 표시를 따라가 봐!',
                ][Math.min(4, bad)])}
        </span>
        <div>
          <button onClick={() => D(-2)}>
            <LibraryBig /> 도감 {count}
          </button>
          <button className="primary" onClick={() => D(-1)}>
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
              <button onClick={() => (slide < 3 ? T(slide + 1) : save({ intro: false }))}>
                {slide < 3 ? '다음' : a === 0 ? '숲으로 출발' : '과수원으로 출발'}
              </button>
            ) : (
              '잠시 뒤 출발해요'
            )}
          </>,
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
          </>,
        )
      ) : paused ? (
        modal(
          <>
            <h2>잠시 탐험을 멈추고 선생님을 바라보세요.</h2>
            {r.message}
          </>,
        )
      ) : book !== null ? (
        <Book
          found={found}
          start={book}
          album={book === -2}
          record={record}
          close={() => D(null)}
        />
      ) : popup === 'seal' ? (
        <SealPuzzle
          area={a}
          solve={() => {
            fx(880)
            M('piece')
          }}
        />
      ) : popup ? (
        modal(
          <>
            {popup === 'settings' ? (
              <>
                <h2>탐험 설정</h2>
                <button onClick={() => A(!music)}>음악 {music ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => H(!sound)}>효과음 {sound ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => U(!low)}>절전 {low ? '켜짐' : '꺼짐'}</button>
                <button onClick={() => location.replace(base)}>나가기</button>
              </>
            ) : popup === 'map' ? (
              <MapView areas={areas} levels={r.levels} step={step} />
            ) : (
              <>
                <Avatar i={0} s={popup === 'piece' ? 'chest' : 'key'} />
                <h2>{popup === 'piece' ? '황금사전 조각 획득!' : '미션 성공!'}</h2>
                {row[0]} · {row[1]}
                {popup === 'piece' && (
                  <p className="reward">
                    조각 {pieces + 1}/{r.levels.length}{' '}
                    {step + 1 < total
                      ? ' · 다음 지역 ' + areas[r.levels[pieces + 1]]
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
            <button
              className="primary"
              onClick={() => {
                if (['win', 'piece'].includes(popup)) save({ step: step + 1 })
                M('')
              }}
            >
              {popup === 'piece' ? '조각 모으기' : popup === 'win' ? '다음 편지' : '닫기'}
            </button>
          </>,
          ['settings', 'map'].includes(popup) ? () => M('') : undefined,
        )
      ) : done ? (
        modal(
          <>
            <div className="finish">★ ★ ★ ★ ★</div>
            <Avatar i={p.pet} />
            <h2>황금사전의 수호자 · {p.name}</h2>탐험 완료! 미션 {total}개 · 낱말 {count}개 ·{' '}
            {title}
            <p>모르는 낱말이 나오면 다시 사전을 펼쳐 봐!</p>
            <button onClick={() => D(-2)}>내 도감</button>
            <button onClick={() => D(-1)}>낱말 더 찾기</button>
            <button onClick={() => location.replace(base)}>처음으로</button>
          </>,
        )
      ) : null}
    </main>
  )
}

function Board({ r, code }) {
  let n = useNow(),
    [qr, Q] = state(''),
    [big, B] = state(false),
    [msg, M] = state(''),
    [err, E] = state('')
  let link = base + '?room=' + code,
    players = Object.entries<any>(r.players || {}),
    size = players.length,
    groups = r.groups || 0,
    left = clock(r, n),
    total = r.levels.length
  function set(o) {
    write(code, '', o).catch(() => E('저장 실패 · 연결을 확인하세요.'))
  }
  useEffect(() => {
    QR.toDataURL(link, { width: 560 }).then(Q)
  }, [])
  useEffect(() => {
    if (r.status === 'intro' && n >= r.start) set(toggleRun(r, n))
  }, [n, r.status])
  let pct = (ps) =>
    Math.round(
      (100 * ps.reduce((s, [, p]) => s + Math.min(total, Math.floor(p.step / 3)), 0)) /
        (Math.max(1, ps.length) * total),
    )
  let percent = Math.min(100, pct(players)),
    team = (id, i) => r.teams?.[id] || (i % groups) + 1
  let tally = rows
    .map(([word], i) => ({
      word,
      num: players.filter(([, p]) => p.found?.[i]).length,
      votes: players.filter(([, p]) => p.vote === i).length,
    }))
    .filter((x) => x.num || x.votes)
    .sort((a, b) => b.num - a.num)
  return (
    <div className="board">
      <div className="dashboard">
        <div className="boardTitle">
          <h2>{r.title}</h2>
          <strong>
            참여 코드 <b>{code}</b>
          </strong>
          <span>
            <UsersRound /> 접속 {players.filter(([, p]) => p.online).length}/{size}명
          </span>
          {!!(r.end || r.left) && (
            <span>
              <Timer /> {formatTime(left)}
            </span>
          )}
        </div>
        <section className="control">
          {!live && <p>같은 브라우저에서만 작동하는 시연 방입니다.</p>}
          {r.status === 'wait' || big ? (
            <>
              <img
                alt="접속 QR"
                width={big ? 480 : 175}
                src={qr || undefined}
                onClick={() => B(!big)}
              />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    E('주소를 복사했어요.')
                  } catch {
                    E(link)
                  }
                }}
              >
                주소 복사
              </button>
              <a href={link} target="_blank" rel="noopener">
                참여 화면
              </a>
            </>
          ) : (
            <button onClick={() => B(true)}>QR 보기</button>
          )}
          <button onClick={() => set({ locked: !r.locked })}>
            {r.locked ? '입장 허용' : '입장 잠금'}
          </button>
          {r.status === 'wait' ? (
            <button
              className="primary"
              onClick={() => {
                B(false)
                set({ status: 'intro', start: Date.now() + 21000 })
              }}
            >
              탐험 시작
            </button>
          ) : r.status === 'end' ? (
            <section>
              <h2>{questions[r.question || 0]}</h2>
              <button onClick={() => set({ question: ((r.question || 0) + 1) % questions.length })}>
                다음 질문
              </button>
              <button
                onClick={() => {
                  if (confirm('진행 기록을 초기화할까요?'))
                    set({
                      status: 'wait',
                      end: 0,
                      left: 0,
                      locked: false,
                      message: '',
                      hint: -1,
                      question: 0,
                      players: Object.fromEntries(
                        players.map(([k, p]) => [
                          k,
                          { name: p.name, pet: p.pet, online: p.online, step: 0 },
                        ]),
                      ),
                    })
                }}
              >
                다시 시작
              </button>
            </section>
          ) : (
            <>
              <button onClick={() => set(toggleRun(r, Date.now()))}>
                {r.status === 'intro'
                  ? '도입 건너뛰기'
                  : r.status === 'run'
                    ? '일시정지'
                    : '계속하기'}
              </button>
              {r.status !== 'intro' && (
                <button
                  onClick={() =>
                    set(
                      r.status === 'pause'
                        ? { left: left + 300 }
                        : { end: Date.now() + (left + 300) * 1000 },
                    )
                  }
                >
                  5분 연장
                </button>
              )}
              <button onClick={() => set({ mute: !r.mute })}>
                {r.mute ? '소리 허용' : '전체 음소거'}
              </button>
              <button onClick={() => set({ status: 'end', end: 0, left: 0 })}>수업 정리</button>
            </>
          )}
          <p role="status">{err}</p>
        </section>
        <div className="bar">
          {
            [
              '안개 속 마을',
              '안개가 걷혀요',
              '꽃이 피었어요',
              '동물이 돌아왔어요',
              '황금빛 성',
              '왕국 축제',
            ][Math.floor(percent / 20)]
          }{' '}
          · 황금사전 복구 {percent}% <progress value={percent} max="100" /> · 완료{' '}
          {players.filter(([, p]) => p.step >= total * 3).length}명
        </div>
        <div className="regions">
          {r.levels.map((a, k) => (
            <section key={a}>
              <strong>{areas[a]}</strong>
              <div>
                {players
                  .filter(([, p]) => p.step < total * 3 && Math.floor(p.step / 3) === k)
                  .map(([id, p]) => (
                    <span key={id}>
                      <Avatar i={p.pet} />
                      {p.name}
                    </span>
                  ))}
              </div>
              <button
                onClick={() => {
                  if (confirm('모두 이 지역으로 이동할까요?'))
                    set(
                      Object.fromEntries(players.map(([id]) => ['players/' + id + '/step', k * 3])),
                    )
                }}
              >
                이동
              </button>
            </section>
          ))}
        </div>
        {Array.from({ length: groups }, (_, i) => (
          <span key={i}>
            {' '}
            {i + 1}모둠 {pct(players.filter(([id], j) => team(id, j) === i + 1))}%{' '}
          </span>
        ))}
        <section>
          <input
            maxLength={60}
            aria-label="안내"
            placeholder="학생에게 보낼 말"
            value={msg}
            onChange={(e) => M(e.target.value)}
          />
          <button onClick={() => set({ message: msg })}>안내</button>
          <select value="" onChange={(e) => set({ message: e.target.value })}>
            <option value="">뜻 보여 주기</option>
            {missions
              .filter((_, i) => r.levels.includes(Math.floor(i / 3)))
              .map(([w, d]) => (
                <option key={w} value={w + ' · ' + d}>
                  {w}
                </option>
              ))}
          </select>
          <select value={r.hint ?? -1} onChange={(e) => set({ hint: +e.target.value })}>
            <option value="-1">힌트 끄기</option>
            {r.levels.flatMap((a) =>
              [0, 1, 2].map((i) => (
                <option key={3 * a + i} value={3 * r.levels.indexOf(a) + i}>
                  {missions[3 * a + i][0]} 힌트
                </option>
              )),
            )}
          </select>
          <button onClick={() => set({ message: '', hint: -1 })}>안내 지우기</button>
        </section>
        <section>
          찾아본 낱말 · 어려운 낱말 투표
          <br />
          {tally.map((o) => (
            <button
              key={o.word}
              onClick={() =>
                alert(
                  rows
                    .find(([w]) => w === o.word)
                    .slice(0, 3)
                    .join('\n'),
                )
              }
            >
              {o.word} {o.num}명 / {o.votes}표
            </button>
          ))}
        </section>
        {!!size && (
          <section>
            <h2>대원별 진행 상황</h2>
            <table>
              <tbody>
                {players.map(([id, p], i) => (
                  <tr key={id}>
                    <td>
                      {p.online ? '접속' : '자리 비움'} · {p.name}
                    </td>
                    <td>
                      미션 {Math.min(p.step, total * 3)}/{total * 3} · 도감{' '}
                      {Object.values(p.found || {}).filter(Boolean).length}
                    </td>
                    <td>
                      {!!groups && (
                        <select
                          value={team(id, i)}
                          onChange={(e) => set({ ['teams/' + id]: +e.target.value })}
                        >
                          {Array.from({ length: groups }, (_, k) => (
                            <option key={k} value={k + 1}>
                              {k + 1}모둠
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        onClick={() => {
                          let name = prompt('새 별명', p.name)
                          if (name?.trim())
                            set({ ['players/' + id + '/name']: name.trim().slice(0, 12) })
                        }}
                      >
                        이름
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('이 학생 기록을 초기화할까요?'))
                            set({
                              ['players/' + id]: {
                                name: p.name,
                                pet: p.pet,
                                step: 0,
                                online: p.online,
                              },
                            })
                        }}
                      >
                        초기화
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('내보낼까요?'))
                            set({ ['players/' + id]: null, ['blocked/' + id]: true })
                        }}
                      >
                        내보내기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        <button onClick={() => location.replace(base)}>홈</button>
        <button
          onClick={() => {
            if (confirm('방과 모든 기록을 지울까요?'))
              write(code, '', null, true).catch(() => E('방 삭제 실패'))
          }}
        >
          방 삭제
        </button>
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
