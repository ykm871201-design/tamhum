import { useState, useRef, useEffect, useCallback } from 'react'
import { areas, questions, rows, missions } from './data'
import {
  clock,
  formatTime,
  toggleRun,
  defaultTeam,
  resetProgress,
  introDuration,
  forgetRoom,
} from './logic'
import { live, write, getServerNow, removeRoom } from './sync'
import { useNow, base, Logout } from './shared'
import { Avatar } from './scene'
import { Dialog } from './ui'
import { UsersRound, Timer } from 'lucide-react'
import type { Room, Player } from './types'
import { route, locate, kind, movePlayer, petsList, tallyProgress, gameModes } from './journey'
import QR from 'qrcode'
type Action = { title: string; name?: string; apply?: (name: string) => Promise<boolean> }
export function Board({ r, code }: { r: Room; code: string }) {
  const [notice, setNotice] = useState('')
  const [action, setAction] = useState<Action | null>(null)
  const [working, setWorking] = useState(false)
  const [qrFailed, setQrFailed] = useState(false)
  function ask(title: string, apply?: Action['apply'], name?: string) {
    setError('')
    setAction({ title, name, apply })
  }
  let n = useNow(),
    [qr, setQr] = useState(''),
    [big, setBig] = useState(false),
    [msg, setMessage] = useState(''),
    [err, setError] = useState('')
  let link = base + '?room=' + code,
    players = Object.entries(r.players ?? {}),
    size = players.length,
    blockedCount = Object.values(r.blocked ?? {}).filter(Boolean).length,
    groups = r.groups || 0,
    left = clock(r, n),
    course = route(r),
    total = course.total
  const set = useCallback(
    async (o: Record<string, unknown>) => {
      setError('')
      try {
        await write(code, '', o)
        return true
      } catch {
        setError('저장 실패 · 연결을 확인하세요.')
        return false
      }
    },
    [code],
  )
  useEffect(() => {
    let active = true
    setQr('')
    setQrFailed(false)
    QR.toDataURL(link, { width: 560 })
      .then((data) => {
        if (active) setQr(data)
      })
      .catch(() => {
        if (active) setQrFailed(true)
      })
    return () => {
      active = false
    }
  }, [link])
  const transitioning = useRef(false)
  const { status, start, minutes } = r
  const launch = useCallback(async () => {
    if (transitioning.current) return
    transitioning.current = true
    try {
      await set(toggleRun({ status: 'intro', minutes }, getServerNow()))
    } finally {
      transitioning.current = false
    }
  }, [minutes, set])
  useEffect(() => {
    if (status === 'intro' && start && n >= start) void launch()
  }, [status, start, n, launch])
  let pct = (ps: [string, Player][]) =>
    Math.round(
      (100 * ps.reduce((s, [, p]) => s + Math.min(total, p.step), 0)) /
        (Math.max(1, ps.length) * total),
    )
  let percent = Math.min(100, pct(players)),
    team = (id: string) => r.teams?.[id] || defaultTeam(id, groups)
  let tally = rows
    .map(([word], i) => ({
      word,
      index: i,
      num: players.filter(([, p]) => p.found?.[i]).length,
      votes: players.filter(([, p]) => p.vote === i).length,
    }))
    .filter((x) => x.num || x.votes)
    .sort((a, b) => b.votes - a.votes || b.num - a.num)
  return (
    <div className="board">
      <div className="dashboard">
        <div className="boardTitle">
          <h2>
            {r.title}
            {r.plan && <small> · {gameModes[r.plan.mode]}</small>}
          </h2>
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
              {qr ? (
                <img alt="접속 QR" width={big ? 480 : 175} src={qr} onClick={() => setBig(!big)} />
              ) : (
                <p>{qrFailed ? 'QR 생성 실패 · 참여 코드를 사용하세요.' : 'QR을 만들고 있어요…'}</p>
              )}
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    setNotice('주소를 복사했어요.')
                  } catch {
                    setNotice(link)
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
            <button onClick={() => setBig(true)}>QR 보기</button>
          )}
          <button onClick={() => set({ locked: !r.locked })}>
            {r.locked ? '입장 허용' : '입장 잠금'}
          </button>
          {blockedCount > 0 && (
            <button
              onClick={() =>
                ask(`내보낸 대원 ${blockedCount}명의 차단을 모두 해제할까요?`, () =>
                  set({ blocked: null }),
                )
              }
            >
              내보낸 대원 {blockedCount}명 · 차단 해제
            </button>
          )}
          {r.status === 'wait' ? (
            <button
              className="primary"
              onClick={() => {
                setBig(false)
                set({ status: 'intro', start: getServerNow() + introDuration })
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
                  ask('진행 기록을 초기화할까요?', () =>
                    set({
                      status: 'wait',
                      start: 0,
                      end: 0,
                      left: 0,
                      timed: false,
                      locked: false,
                      message: '',
                      hint: -1,
                      question: 0,
                      ...(r.plan
                        ? { 'plan/seed': crypto.getRandomValues(new Uint32Array(1))[0] }
                        : {}),
                      ...Object.assign({}, ...players.map(([id]) => resetProgress(id))),
                    }),
                  )
                }}
              >
                다시 시작
              </button>
            </section>
          ) : (
            <>
              <button
                onClick={() =>
                  r.status === 'intro' ? launch() : set(toggleRun(r, getServerNow()))
                }
              >
                {r.status === 'intro'
                  ? '도입 건너뛰기'
                  : r.status === 'run'
                    ? '일시정지'
                    : '계속하기'}
              </button>
              {r.status !== 'intro' && !!(r.minutes || r.left || r.end || r.timed) && (
                <button
                  onClick={() =>
                    set(
                      r.status === 'pause'
                        ? { left: left + 300 }
                        : { end: getServerNow() + (left + 300) * 1000 },
                    )
                  }
                >
                  5분 연장
                </button>
              )}
              {(r.plan?.mode === 'battle' ||
                r.plan?.mode === 'delivery' ||
                r.plan?.mode === 'minigame') && (
                <button
                  disabled={!size || r.status !== 'run'}
                  onClick={() =>
                    ask('친구와 장비는 남기고 한 판 더 할까요?', () =>
                      set(
                        Object.assign(
                          { 'plan/seed': crypto.getRandomValues(new Uint32Array(1))[0] },
                          ...players.map(([id]) => ({
                            ...movePlayer(id, 0, course),
                            ['players/' + id + '/wins']: null,
                          })),
                        ),
                      ),
                    )
                  }
                >
                  한 판 더
                </button>
              )}
              {r.plan && (
                <button
                  disabled={
                    !players.some(([, p]) => p.step < total && locate(course, p.step).id >= 10)
                  }
                  onClick={() =>
                    ask('진행 중인 특별 이벤트를 건너뛸까요?', () =>
                      set(
                        Object.assign(
                          {},
                          ...players.map(([id, p]) => {
                            const s = locate(course, p.step)
                            return p.step < total && s.id >= 10
                              ? movePlayer(id, s.start + s.size, course)
                              : {}
                          }),
                        ),
                      ),
                    )
                  }
                >
                  이벤트 건너뛰기
                </button>
              )}
              <button onClick={() => set({ mute: !r.mute })}>
                {r.mute ? '소리 허용' : '전체 음소거'}
              </button>
              <button onClick={() => set({ status: 'end', end: 0, left: 0 })}>수업 정리</button>
            </>
          )}
          <p role="status">{notice}</p>
          {err && !action && <p role="alert">{err}</p>}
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
          {players.filter(([, p]) => p.step >= total).length}명
        </div>
        <div className="regions">
          {course.stages.map(({ id: a, start, name, size: length }) => (
            <section key={a} data-area={a}>
              <strong>{name}</strong>
              <div>
                {players
                  .filter(([, p]) => p.step >= start && p.step < start + length)
                  .map(([id, p]) => (
                    <span key={id}>
                      <Avatar i={p.pet} />
                      {p.name}
                    </span>
                  ))}
              </div>
              <button
                disabled={!size}
                onClick={() =>
                  ask('모두 이 지역으로 이동할까요?', () =>
                    set(
                      Object.assign(
                        {},
                        ...players.map(([id]) =>
                          r.plan
                            ? movePlayer(id, start, course)
                            : { ['players/' + id + '/step']: start },
                        ),
                      ),
                    ),
                  )
                }
              >
                이동
              </button>
            </section>
          ))}
        </div>
        {Array.from({ length: groups }, (_, i) => (
          <span key={i}>
            {' '}
            {i + 1}모둠 {pct(players.filter(([id]) => team(id) === i + 1))}%{' '}
          </span>
        ))}
        <section>
          <input
            maxLength={60}
            aria-label="안내"
            placeholder="학생에게 보낼 말"
            value={msg}
            onChange={(e) => setMessage(e.target.value)}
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
          {r.plan?.mode !== 'battle' &&
            r.plan?.mode !== 'delivery' &&
            r.plan?.mode !== 'minigame' && (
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
          )}
          <button onClick={() => set({ message: '', hint: -1 })}>안내 지우기</button>
        </section>
        <section>
          찾아본 낱말 · 어려운 낱말 투표
          <br />
          {tally.map((o) => (
            <button key={o.word} onClick={() => ask(rows[o.index].slice(0, 3).join('\n'))}>
              {o.word} {o.num}명 / {o.votes}표
            </button>
          ))}
        </section>
        {!!size && (
          <section>
            <h2>대원별 진행 상황</h2>
            <table>
              <tbody>
                {players.map(([id, p]) => (
                  <tr key={id}>
                    <td>
                      {p.online ? '접속' : '자리 비움'} · {p.name}
                    </td>
                    <td>
                      {r.plan && <StudentState player={p} course={course} />}미션{' '}
                      {Math.min(p.step, total)}/{total} · 도감{' '}
                      {Object.values(p.found || {}).filter(Boolean).length}
                    </td>
                    <td>
                      {!!groups && (
                        <select
                          value={team(id)}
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
                        onClick={() =>
                          ask(
                            '새 별명',
                            (name) => set({ ['players/' + id + '/name']: name.trim() }),
                            p.name,
                          )
                        }
                      >
                        이름
                      </button>
                      <button
                        onClick={() =>
                          ask('이 학생 기록을 초기화할까요?', () => set(resetProgress(id)))
                        }
                      >
                        초기화
                      </button>
                      <button
                        onClick={() => {
                          ask('내보낼까요?', () =>
                            set({ ['players/' + id]: null, ['blocked/' + id]: true }),
                          )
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
            ask('방과 모든 기록을 지울까요?', async () => {
              try {
                await removeRoom(code, r.owner)
                forgetRoom(code)
                location.replace(base)
                return true
              } catch {
                setError('방 삭제 실패 · 연결과 권한을 확인하세요.')
                return false
              }
            })
          }}
        >
          방 삭제
        </button>
        {live && <Logout />}
        {action && (
          <Dialog label="선생님 확인" close={working ? undefined : () => setAction(null)}>
            <h2 style={{ whiteSpace: 'pre-line' }}>{action.title}</h2>
            <form
              onSubmit={async (event) => {
                event.preventDefault()
                if (working) return
                setWorking(true)
                try {
                  if (!action.apply || (await action.apply(action.name ?? ''))) setAction(null)
                } finally {
                  setWorking(false)
                }
              }}
            >
              {action.name !== undefined && (
                <input
                  autoFocus
                  aria-label="새 별명"
                  maxLength={12}
                  value={action.name}
                  onChange={(e) => setAction({ ...action, name: e.target.value })}
                />
              )}
              {action.apply && (
                <button type="button" disabled={working} onClick={() => setAction(null)}>
                  취소
                </button>
              )}
              <button className="primary" disabled={working || action.name?.trim() === ''}>
                확인
              </button>
              {err && <p role="alert">{err}</p>}
            </form>
          </Dialog>
        )}
      </div>
    </div>
  )
}
function StudentState({ player: p, course }: { player: Player; course: ReturnType<typeof route> }) {
  const current = locate(course, p.step),
    stats = tallyProgress(p, course)
  return (
    <div className="student-state">
      <b>
        {p.step >= course.total
          ? '완료'
          : kind(current.id) +
            ' · ' +
            current.name +
            ' ' +
            (current.round + 1) +
            '/' +
            current.size}
      </b>
      <br />
      탐험 {stats.탐험} · 미니게임 {stats.미니게임} · 전투 {stats.전투} · 배달 {stats.배달} · 보호막{' '}
      {stats.보스}/5 {p.rewards?.event14 ? '결전 완료' : ''}
      <br />펫 {petsList.filter((_, i) => p.rewards?.['pet' + i]).join(', ') || '없음'}
    </div>
  )
}
