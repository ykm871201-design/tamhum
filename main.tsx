import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { areas, pets, allLevels, chapters } from './data'
import { Avatar } from './scene'
import { joinRoom, login, live, read, watch, write, advance, configError } from './sync'
import { Home, Dialog } from './ui'
import { loadSolo, validRoom, forgetRoom, recentRoom } from './logic'
import { base, modal, Logout } from './shared'
import { Check } from 'lucide-react'
import { tone } from './audio'
import { Board } from './Board'
import { Game } from './Game'
import { makePlan, gameModes, events, arcadeMinigames, stageNames, route } from './journey'
import type { Room, Options, Mode } from './types'
import '@fontsource/jua/korean.css'
import '@fontsource/jua/latin.css'
import './style.css'

const query = new URLSearchParams(location.search).get('room')
function App() {
  let [screen, setScreen] = useState(query ? 'join' : 'home'),
    [code, setCode] = useState(query || ''),
    [id, setId] = useState(''),
    [room, setRoom] = useState<Room | null>(null),
    [pet, setPet] = useState(0),
    [name, setName] = useState(''),
    [err, setError] = useState(''),
    [busy, setBusy] = useState(false)
  let [solo, setSolo] = useState(loadSolo),
    [sound, setSound] = useState(true),
    [options, setOptions] = useState<Options>({
      title: '우리 반 낱말 탐험대',
      minutes: 25,
      groups: 0,
      easy: true,
      levels: chapters[0],
    })
  const soloRef = useRef(solo)
  soloRef.current = solo
  const [soloCourse, setSoloCourse] = useState<'quest' | 'full' | 'minigame' | 'all' | 'part2'>(
    'quest',
  )
  const [mode, setMode] = useState<Mode>('quest'),
    [special, setSpecial] = useState(events),
    [boss, setBoss] = useState(true)
  const [battles, setBattles] = useState(3),
    [deliveries, setDeliveries] = useState(3),
    [minigames, setMinigames] = useState(3)
  const [seed] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0])
  const arcade = mode === 'battle' || mode === 'delivery' || mode === 'minigame'
  const levels =
    mode === 'battle'
      ? [0, 2]
      : mode === 'delivery'
        ? [1, 3]
        : mode === 'minigame'
          ? chapters[0]
          : options.levels
  const plan = makePlan(levels, mode, special, boss, battles, deliveries, seed, minigames)
  const [overwrite, setOverwrite] = useState(false)
  function navigate(next: string) {
    if (sound) tone(523)
    setScreen(next)
    setError('')
  }
  let teacher = screen === 'admin'
  function error() {
    setError('연결을 확인해 주세요. 방이 닫혔거나 접근 권한이 없어요.')
  }
  useEffect(() => {
    if (!id) return
    return watch(
      code,
      id,
      teacher,
      (r) => {
        if (!r || (!teacher && validRoom(r) && !r.players?.[id])) {
          if (teacher) {
            forgetRoom(code)
            location.replace(base)
            return
          }
          setRoom(null)
          setError('방이 종료되었거나 탐험대에서 나왔어요.')
          return
        }
        if (!validRoom(r)) {
          setRoom(null)
          error()
          return
        }
        setRoom(r)
        setError('')
      },
      error,
    )
  }, [code, id, teacher])
  async function enter(host = false, resume = false) {
    setBusy(true)
    setError('')
    try {
      if (screen === 'solo') {
        const soloPlan =
          soloCourse === 'quest'
            ? makePlan(chapters[0])
            : soloCourse === 'full'
              ? makePlan(allLevels, 'full', [], true, 3, 3, undefined, 3)
              : soloCourse === 'minigame'
                ? makePlan(chapters[0], 'minigame', [], false, 3, 3, undefined, 3)
                : undefined
        let p = resume
          ? solo
          : {
              name: name.trim() || '탐험가',
              pet,
              step: 0,
              found: {},
              intro: true,
              secondHalf: soloCourse === 'part2',
              ...(soloPlan ? { plan: soloPlan } : {}),
              easy: options.easy,
            }
        if (!p) return
        localStorage.setItem('solo', JSON.stringify(p))
        setSolo(p)
        setScreen('play')
        return
      }
      let uid = await login(host),
        key =
          host && !resume
            ? String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
            : resume
              ? recentRoom()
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
            {
              ...options,
              plan,
              levels: levels.length
                ? levels
                : Array.from(
                    new Set(plan.order.map((i) => (i >= 15 ? i - 15 : i >= 10 ? i - 10 : i))),
                  ),
              title: options.title.trim(),
              owner: uid,
              status: 'wait',
              locked: false,
            },
            true,
          )
          try {
            localStorage.setItem('lastRoom', key)
          } catch {
            /* Optional shortcut. */
          }
        }
      } else await joinRoom(key, uid, name.trim(), pet)
      setCode(key)
      setId(uid)
      setScreen(host ? 'admin' : 'student')
    } catch (e) {
      setError(
        screen === 'solo'
          ? '탐험을 저장하지 못했어요. 저장 공간을 확인해 주세요.'
          : configError
            ? '교실 설정을 확인해 주세요.'
            : e instanceof Error && 'code' in e && e.code === 'auth/popup-blocked'
              ? '브라우저에서 팝업을 허용한 뒤 다시 로그인해 주세요.'
              : host
                ? '로그인 또는 방 생성을 확인해 주세요.'
                : '방 번호와 별명, 입장 잠금을 확인해 주세요. 교사와 학생은 별도 브라우저 프로필을 사용해 주세요.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (screen === 'play' && solo) {
    const planAreas = solo.plan ? solo.plan.order.filter((n) => n < 10) : []
    return (
      <Game
        sound={sound}
        setSound={setSound}
        p={solo}
        room={{
          plan: solo.plan,
          levels: solo.plan
            ? planAreas.length
              ? planAreas
              : chapters[0]
            : solo.secondHalf
              ? chapters[1]
              : allLevels,
          status: solo.intro ? 'intro' : 'run',
          easy: solo.easy ?? options.easy,
        }}
        error={err}
        save={async (patch) => {
          try {
            const prev = soloRef.current
            if (!prev) return false
            const next = {
              ...prev,
              ...patch,
              ...(patch.found ? { found: { ...prev.found, ...patch.found } } : {}),
              ...(patch.wins ? { wins: { ...prev.wins, ...patch.wins } } : {}),
              ...(patch.rewards ? { rewards: { ...prev.rewards, ...patch.rewards } } : {}),
            }
            localStorage.setItem('solo', JSON.stringify(next))
            soloRef.current = next
            setSolo(next)
            setError('')
            return true
          } catch {
            setError('저장 공간을 확인하고 다시 시도해 주세요.')
            return false
          }
        }}
      />
    )
  }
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
        setSound={setSound}
        myId={id}
        p={room.players![id]}
        room={room}
        save={async (patch) => {
          try {
            if (patch.step !== undefined) return await advance(code, id, patch)
            await write(code, 'players/' + id, patch)
            setError('')
            return true
          } catch {
            error()
            return false
          }
        }}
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
        onChange={(e) => setName(e.target.value)}
      />
      <div className="pets">
        {pets.map((n, i) => (
          <button
            key={n}
            aria-pressed={pet === i}
            className={pet === i ? 'active' : ''}
            onClick={() => setPet(i)}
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
        onChange={() => setOptions({ ...options, easy: !options.easy })}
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
          setSound(!sound)
        }}
      />
      {screen !== 'home' &&
        modal(
          <>
            {screen === 'host' ? (
              <>
                <h2>탐험대 만들기</h2>
                {live && <Logout />}
                {configError && (
                  <p role="alert">교실 설정 오류가 있어요. 혼자 연습하기는 사용할 수 있어요.</p>
                )}
                {!live && !configError && (
                  <p>기기 내 시연 모드 · 같은 브라우저의 다른 탭에서만 참여 가능</p>
                )}
                <input
                  aria-label="탐험대 이름"
                  maxLength={32}
                  value={options.title}
                  onChange={(e) => setOptions({ ...options, title: e.target.value })}
                />
                <select
                  aria-label="수업 시간"
                  value={options.minutes}
                  onChange={(e) => setOptions({ ...options, minutes: +e.target.value })}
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
                  onChange={(e) => setOptions({ ...options, groups: +e.target.value })}
                >
                  {[0, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <option value={i} key={i}>
                      {i ? i + '모둠' : '개인전'}
                    </option>
                  ))}
                </select>
                <br />
                <label>
                  게임 구성{' '}
                  <select
                    aria-label="게임 구성"
                    value={mode}
                    onChange={(e) => {
                      const nextMode = e.target.value as Mode
                      setMode(nextMode)
                      if (nextMode === 'full') setOptions({ ...options, levels: allLevels })
                      else if (!options.levels.length)
                        setOptions({ ...options, levels: chapters[0] })
                      if (nextMode === 'quest') {
                        setSpecial(events)
                        setBoss(true)
                      }
                    }}
                  >
                    {Object.entries(gameModes).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {mode !== 'basic' && (
                  <div className="plan-fields">
                    {mode !== 'delivery' && mode !== 'minigame' && mode !== 'full' && (
                      <label>
                        전투{' '}
                        <select
                          aria-label="전투 문제 수"
                          value={battles}
                          onChange={(e) => setBattles(+e.target.value)}
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>
                              {n}문제씩
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {mode !== 'battle' && mode !== 'minigame' && mode !== 'full' && (
                      <label>
                        배달{' '}
                        <select
                          aria-label="배달 미션 수"
                          value={deliveries}
                          onChange={(e) => setDeliveries(+e.target.value)}
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>
                              {n}건씩
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {(mode === 'full' || mode === 'minigame' || mode === 'custom') && (
                      <label>
                        미니게임{' '}
                        <select
                          aria-label="미니게임 라운드 수"
                          value={minigames}
                          onChange={(e) => setMinigames(+e.target.value)}
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>
                              {n}라운드씩
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {!arcade && (
                      <>
                        {mode !== 'full' && (
                          <label>
                            <input
                              type="checkbox"
                              checked={!!special.length}
                              onChange={(e) => setSpecial(e.target.checked ? events : [])}
                            />{' '}
                            특별 이벤트
                          </label>
                        )}
                        <label>
                          <input
                            type="checkbox"
                            disabled={!levels.length}
                            checked={boss && !!levels.length}
                            onChange={(e) => setBoss(e.target.checked)}
                          />{' '}
                          최종 보스전
                        </label>
                      </>
                    )}
                  </div>
                )}
                {mode === 'custom' && (
                  <div className="zone-select">
                    {[...events, ...arcadeMinigames].map((n) => (
                      <button
                        key={n}
                        aria-pressed={special.includes(n)}
                        onClick={() =>
                          setSpecial(
                            special.includes(n) ? special.filter((i) => i !== n) : [...special, n],
                          )
                        }
                      >
                        {stageNames[n]}
                      </button>
                    ))}
                  </div>
                )}
                {!arcade && (
                  <>
                    <div className="courses">
                      {[allLevels, ...chapters].map((levels, i) => (
                        <button key={i} onClick={() => setOptions({ ...options, levels })}>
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
                            setOptions({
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
                  </>
                )}
                <p className="reward">
                  {plan.order.length}구간 · 총 {route({ levels, plan }).total}단계
                  {arcade ? ' · 완주 후 반복 가능' : ''}
                </p>
                <br />
                <button
                  disabled={busy || !plan.order.length || !options.title.trim()}
                  className="primary"
                  onClick={() => enter(true)}
                >
                  방 만들기
                </button>
                {recentRoom() && (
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
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  />
                ) : (
                  <>
                    <div className="courses">
                      <button
                        aria-pressed={soloCourse === 'quest'}
                        onClick={() => setSoloCourse('quest')}
                      >
                        종합 모험 · 10구간
                      </button>
                      <button
                        aria-pressed={soloCourse === 'full'}
                        onClick={() => setSoloCourse('full')}
                      >
                        미니게임 풀 모험 · 65단계
                      </button>
                      <button
                        aria-pressed={soloCourse === 'minigame'}
                        onClick={() => setSoloCourse('minigame')}
                      >
                        미니게임 아케이드 · 15개
                      </button>
                      <button
                        aria-pressed={soloCourse === 'all'}
                        onClick={() => setSoloCourse('all')}
                      >
                        전체 탐험 · 30개
                      </button>
                      <button
                        aria-pressed={soloCourse === 'part2'}
                        onClick={() => setSoloCourse('part2')}
                      >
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
                    if (screen === 'solo' && solo) setOverwrite(true)
                    else enter()
                  }}
                >
                  {screen === 'solo' ? '새 탐험' : '입장하기'}
                </button>
                {screen === 'solo' && solo && (
                  <>
                    <button onClick={() => enter(false, true)}>이어하기</button>
                    <p>
                      저장된 탐험 · {solo.name} · {solo.step}/
                      {solo.plan
                        ? route({ levels: [], plan: solo.plan }).total
                        : solo.secondHalf
                          ? 15
                          : 30}
                    </p>
                  </>
                )}
              </>
            )}
            {err && <p role="alert">{err}</p>}
          </>,
          busy ? undefined : () => navigate('home'),
          screen,
        )}
      {overwrite && (
        <Dialog label="새 탐험 확인" close={() => setOverwrite(false)}>
          <h2>저장된 탐험을 지우고 새로 시작할까요?</h2>
          <button onClick={() => setOverwrite(false)}>취소</button>
          <button
            className="primary"
            onClick={() => {
              setOverwrite(false)
              enter()
            }}
          >
            확인
          </button>
        </Dialog>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
