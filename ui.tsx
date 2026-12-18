import { missions, seals } from './data'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  GraduationCap,
  Play,
  Star,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

export function Dialog({
  children,
  close,
  kind = '',
  label = '탐험 안내',
}: {
  children: ReactNode
  close?: () => void
  kind?: string
  label?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={label}
      className={'veil ' + kind}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
    >
      {close && (
        <button className="close" aria-label="닫기" onClick={close}>
          <X />
        </button>
      )}
      {children}
    </dialog>
  )
}

export function Home({
  navigate,
  sound,
  toggle,
}: {
  navigate: (next: string) => void
  sound: boolean
  toggle: () => void
}) {
  const [help, setHelp] = useState(false)
  return (
    <div className="hero">
      <div className="tools">
        <button aria-label={sound ? '효과음 끄기' : '효과음 켜기'} onClick={toggle}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button aria-label="놀이 방법" onClick={() => setHelp(true)}>
          <CircleHelp />
        </button>
      </div>
      <div className="logo">
        <div className="crest">
          <Star />
          <BookOpen />
          <Star />
        </div>
        <h1>
          낱말 <span>탐험대</span>
        </h1>
        <div className="ribbon">사라진 황금사전을 찾아서</div>
      </div>
      <div className="menu">
        <button className="primary" onClick={() => navigate('join')}>
          <Play fill="currentColor" />
          탐험 시작하기
          <ChevronRight />
        </button>
        <button onClick={() => navigate('solo')}>
          <UserRound />
          혼자 연습하기
          <ChevronRight />
        </button>
        <button className="teacher" onClick={() => navigate('host')}>
          <GraduationCap />
          선생님 입장
        </button>
      </div>
      {help && (
        <Dialog label="놀이 방법" close={() => setHelp(false)}>
          <h2>놀이 방법</h2>
          <ol className="guide">
            <li>
              친구들과 함께라면 선생님이 알려 주신 참여 코드 6자리를 입력해. 혼자서도 연습할 수
              있어!
            </li>
            <li>편지를 읽고 알맞은 그림을 눌러 봐. 키보드의 1, 2, 3으로도 고를 수 있어.</li>
            <li>낯선 낱말은 작은 사전에서 찾아봐. 찾은 낱말은 도감에 모여.</li>
            <li>
              한 지역에 편지는 3장씩 있어. 2부에서는 마지막에 빈칸에 알맞은 낱말도 골라야 조각을
              얻어!
            </li>
            <li>
              종합 모험에서는 낱말 카드를 골라 마법을 쓰고, 가방 속 물건을 끌어 배달해. 물건과
              목적지를 차례로 눌러도 돼!
            </li>
            <li>
              별 버튼에서 펫과 장비를 골라 봐. 마지막에는 안개 마법사의 보호막 다섯 개를 풀어 줘!
            </li>
            <li>
              미니게임 풀 모험에서는 기억의 석판, 글자 조립, 낚시·별똥별 잡기, 낱말 분류, 가나다
              책꽂이까지 5가지 미니게임을 즐길 수 있어!
            </li>
          </ol>
          <button className="primary" onClick={() => setHelp(false)}>
            알겠어!
          </button>
        </Dialog>
      )}
    </div>
  )
}

export function MapView({
  levels,
  step,
  areas,
}: {
  levels: number[]
  step: number
  areas: string[]
}) {
  return (
    <>
      <h2>
        탐험 지도 · {step}/{levels.length * 3}
      </h2>
      <ol className="route">
        {levels.map((area, i) => {
          let complete = Math.min(3, Math.max(0, step - i * 3))
          return (
            <li key={area} className={Math.floor(step / 3) === i ? 'current' : ''}>
              <span>{i + 1}</span>
              {areas[area]}
              <div>
                {[1, 2, 3].map((j) => (
                  <Star key={j} fill={j <= complete ? '#ffbb23' : 'none'} />
                ))}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
export function SealPuzzle({ area, solve }: { area: number; solve: () => void }) {
  const [miss, setMiss] = useState('')
  const seal = seals[area]
  const choices = missions.slice(area * 3, area * 3 + 3)
  const pick = (index: number) => {
    const [word, meaning] = choices[index]
    if (word === seal.answer) solve()
    else setMiss('다시 골라 봐! ' + word + ' · ' + meaning)
  }
  const pickRef = useRef(pick)
  pickRef.current = pick
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        !event.repeat &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        /^[123]$/.test(event.key)
      )
        pickRef.current(Number(event.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const [before, after] = seal.sentence.split('□')
  return (
    <Dialog kind="seal" label="낱말 봉인">
      <BookOpen />
      <h2>마지막 봉인을 풀어 줘!</h2>
      <p>빈칸에 들어갈 낱말을 골라 봐.</p>
      <div key={miss} className={miss ? 'sentence shake' : 'sentence'}>
        {before}
        <strong>?</strong>
        {after}
      </div>
      {choices.map(([word], index) => (
        <button key={word} onClick={() => pick(index)}>
          {word}
        </button>
      ))}
      <p role="status">{miss}</p>
    </Dialog>
  )
}
