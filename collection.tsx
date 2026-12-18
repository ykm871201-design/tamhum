import React, { useEffect, useRef, useState } from 'react'
import { Dialog } from './ui'
import { brush } from './sprites'
import { createRenderer } from './art'
import { petsList, outfits, stageNames, rewards } from './journey'
import type { Player, Save } from './types'
import { missions } from './data'
export const Badge = React.memo(function Badge({
  name,
  index = 0,
}: {
  name: string
  index?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, 72, 72)
    const b = brush(ctx),
      art = createRenderer(ctx)
    if (name === 'pet') b.at(36, 62, [1.18, 1, 0.69][index], () => b.monster(index, 0.1))
    if (name === 'parcel') b.at(36, 45, 2.25, () => b.parcel(index))
    if (name === 'gear')
      b.at(36, 44, 2, () => {
        if (index === 0) b.bag()
        if (index === 1) b.wand()
        if (index === 2) b.crown(0)
        if (index === 3) {
          for (let j = 0; j < 17; j++)
            b.block(-5 - j * 0.42, j - 9, 10 + j * 0.84, 2, j > 14 ? '#ffcf53' : '#cf3457')
          b.star(0, -9, 4)
        }
      })
    if (name === 'picture') {
      const area = Math.floor(index / 3)
      if (area === 1) {
        for (let j = 0; j < 48; j++) b.pixel(10 + j * 0.42, 12 + j, 52 - j * 0.84, 2, '#57985a')
        for (let j = 0; j < 3; j++)
          b.ball(19 + j * 9, 55 - j * 20, 5, 5, index % 3 === j ? '#ffb720' : '#acdaa1')
      } else b.at(36, 56, 1, () => art.item(missions[index][4].split(' ')[+missions[index][5]]))
    }
  }, [name, index])
  return <canvas ref={ref} width="72" height="72" aria-hidden="true" />
})
export function Collection({ p, save, close }: { p: Player; save: Save; close: () => void }) {
  const [error, fail] = useState(false)
  const [busy, pending] = useState(false)
  const r = p.rewards ?? {}
  const count = Object.values(p.found ?? {}).filter(Boolean).length
  return (
    <Dialog label="펫 도감과 장비" kind="collection" close={close}>
      <h2>펫 도감과 장비</h2>
      {[petsList, outfits].map((items, j) => (
        <section key={j}>
          <h3>{j ? '꾸미기' : '함께 걷는 친구'}</h3>
          {items.map((label, i) => {
            const type = j ? 'gear' : 'pet',
              active = (j ? p.outfit : p.buddy) === i,
              owned = r[type + i]
            return (
              <button
                key={label}
                disabled={!owned || busy}
                aria-pressed={active}
                onClick={async () => {
                  pending(true)
                  fail(!(await save(j ? { outfit: active ? -1 : i } : { buddy: active ? -1 : i })))
                  pending(false)
                }}
              >
                <Badge name={type} index={i} />
                {label}
                <small>
                  {owned
                    ? active
                      ? '장착 중 · 해제'
                      : '장착하기'
                    : stageNames[
                        +Object.keys(rewards).find((k) => rewards[+k].includes(type + i))!
                      ] + ' 완료'}
                </small>
              </button>
            )
          })}
        </section>
      ))}
      {error && <p role="alert">장착을 저장하지 못했어요.</p>}
      <h3>나의 칭호</h3>
      <p>
        {[
          '초보 탐험가',
          (r.pet0 || r.pet1) && '몬스터와 친구가 된 용사',
          (r.gear0 || r.gear3) && '정확한 배달부',
          Object.keys(p.wins ?? {}).length >= 15 && '미니게임 달인',
          count >= 3 && '낱말 수집가',
          count >= 30 && '낱말 백과사전',
          r.pet2 && '황금사전의 수호자',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </Dialog>
  )
}
const stories: Record<number, string[]> = {
  10: ['미안해! 낱말이 너무 맛있어 보여서 그랬어.', '나도 너와 함께 모험을 떠나고 싶어!'],
  11: ['산골 마을에 택배가 모두 도착했어요!', '언덕을 오르내린 네게 황금 가방을 줄게.'],
  12: ['먹물을 닦으니 문장이 보이네!', '다음부터는 나도 함께 읽을래.'],
  13: ['섬 구석구석까지 배달해 줘서 고마워!', '안개를 헤쳐 나갈 망토를 선물할게.'],
  14: [
    '안개 마법사  “사실 나도 낱말의 뜻을 잘 몰랐어.”',
    '“친구들이 하는 말을 이해하지 못해서 속상했거든.”',
    '사전 요정  “그럴 때는 국어사전에서 뜻을 찾아보면 돼!”',
    '“우리 함께 새로운 낱말을 알아 가자!”',
    '황금사전이 완성되고 마을에 평화가 찾아왔어요.',
  ],
}
export function Prize({ p, save, low }: { p: Player; save: Save; low: boolean }) {
  const id = p.prize!,
    boss = id === 14,
    canvas = useRef<HTMLCanvasElement>(null)
  const [part, setPart] = useState(0),
    [error, fail] = useState(false),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!,
      b = brush(ctx),
      art = createRenderer(ctx)
    let start = performance.now(),
      frame = 0,
      last = 0
    function draw(now: number) {
      if (!low) frame = requestAnimationFrame(draw)
      if ((now - last < 32 || document.hidden) && !low) return
      last = now
      const t = low ? 3 : (now - start) / 1000,
        q = Math.min(1, t / 1.1)
      ctx.clearRect(0, 0, 300, 108)
      if (boss) {
        for (let j = 0; j < 6; j++)
          b.at(20 + j * 55, 101, 0.67, () => art.item(j % 2 ? 'tree' : 'house'))
        for (const n of [0, 1])
          if (p.rewards?.['pet' + n]) {
            b.at(48 + 204 * n, 85, 1, () => b.monster(n, t))
            for (let i = 0; i < 7; i++)
              b.star(
                51 + 198 * n + (1 - 2 * n) * 96 * ((t + i * 0.08) % 1),
                62 - 29 * Math.sin(((t + i * 0.08) % 1) * Math.PI),
                3,
              )
          }
        b.at(150, 99, q * 1.1, () => art.item('book'))
      }
      if (id % 2 === 0)
        b.at(150, boss ? 58 : 96, (boss ? 1.1 : 1.8) * (1 - q * 0.52), () =>
          b.monster((id - 10) / 2, t),
        )
      else b.at(150, 73, 2.9, () => b.bag(true))
      for (let j = 0; j < 16; j++)
        b.star(
          150 + Math.cos(j * 2 + t) * q * 92,
          53 + Math.sin(j * 2 + t) * 40,
          (j % 3) + 1,
          '#ffdc5a',
        )
    }
    draw(start)
    return () => cancelAnimationFrame(frame)
  }, [id, low, p.rewards?.pet0, p.rewards?.pet1])
  return (
    <Dialog label="모험 보상" kind="prize">
      <h2>{boss ? '황금사전 복구!' : id % 2 ? '배달 완료!' : '새로운 친구가 생겼어!'}</h2>
      <canvas width="300" height="108" ref={canvas} />
      <p>{stories[id][part]}</p>
      <div>
        {rewards[id].map((key) => (
          <span key={key}>
            <Badge name={key.slice(0, -1)} index={+key.at(-1)!} />
            {(key.startsWith('pet') ? petsList : outfits)[+key.at(-1)!]} 획득
          </span>
        ))}
      </div>
      {error && <p role="alert">저장을 다시 시도해 주세요.</p>}
      <button
        disabled={busy}
        className="primary"
        onClick={async () => {
          if (part < stories[id].length - 1) setPart(part + 1)
          else {
            setBusy(true)
            fail(!(await save({ prize: -1 })))
            setBusy(false)
          }
        }}
      >
        {part < stories[id].length - 1 ? '다음' : '계속 탐험'}
      </button>
    </Dialog>
  )
}
