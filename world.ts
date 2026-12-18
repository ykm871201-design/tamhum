import { createRenderer } from './art'
import { brush } from './sprites'
import { encounterBgKey, getBgImage } from './backgrounds'
import type { Player } from './types'
import { isParcel } from './journey'
export const width = 480,
  height = 222
export type XY = [number, number]
export const mountain: XY[] = [
  [69, 203],
  [181, 203],
  [315, 203],
  [142, 132],
  [251, 132],
  [365, 132],
  [224, 64],
  [326, 64],
  [419, 64],
]
export const island: XY[] = [
  [48, 111],
  [208, 70],
  [394, 46],
  [165, 147],
  [381, 132],
  [412, 201],
]
export const choices: XY[] = [
  [110, 162],
  [240, 162],
  [370, 162],
]
const base: XY = [237, 205]
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const sin = Math.sin,
  cos = Math.cos
export function destinations(id: number) {
  return id === 11 ? mountain : id === 13 ? island : choices
}
function walk(id: number, index: number): XY[] {
  const end = destinations(id)[index]
  if (id === 11) {
    const level = Math.floor(index / 3)
    return [
      base,
      ...(level
        ? ([
            [84, 194],
            [76, 155],
            [200, 139],
          ] as XY[])
        : []),
      ...(level === 2
        ? ([
            [410, 143],
            [447, 93],
            [361, 75],
          ] as XY[])
        : []),
      end,
    ]
  }
  if (id === 13) {
    const routes: XY[][] = [
      [
        [182, 178],
        [171, 104],
        [115, 104],
      ],
      [
        [281, 122],
        [251, 87],
      ],
      [
        [281, 122],
        [313, 78],
        [350, 67],
      ],
      [[182, 178]],
      [
        [281, 122],
        [332, 121],
      ],
      [[320, 189]],
    ]
    return [base, ...routes[index], end]
  }
  return [base, end]
}
function position(points: XY[], ratio: number): XY {
  const segments = points.length - 1
  const index = Math.min(segments - 1, Math.floor(ratio * segments)),
    u = ratio * segments - index
  const [x, y] = points[index],
    [a, b] = points[index + 1]
  return [x + (a - x) * u, y + (b - y) * u]
}
function ground(c: CanvasRenderingContext2D, id: number) {
  const { pixel, dot, ball, star, at } = brush(c),
    art = createRenderer(c)
  const night = id === 14,
    water = id === 12
  const sky = c.createLinearGradient(0, 0, 0, 170)
  sky.addColorStop(0, night ? '#292354' : water ? '#5c98e9' : '#54bcf6')
  sky.addColorStop(1, night ? '#ac79de' : water ? '#ffdca0' : '#fff6c1')
  c.fillStyle = sky
  c.fillRect(0, 0, width, height)
  let seed = 42
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tree = (x: number, y: number, s = 1) => at(x, y, s, () => art.item('tree'))
  function path(points: XY[], w: number, color: string) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i]
      const len = Math.hypot(u - x, v - y)
      for (let j = 0; j <= len; j += 2)
        dot(x + ((u - x) * j) / len, y + ((v - y) * j) / len, w, Math.round(w * 0.75), color)
    }
  }
  function trail(route: XY[], w = 7) {
    path(route, w + 2, '#9a7844')
    path(route, w, '#ffdf94')
  }
  dot(85, 39, 24, 24, night ? '#ffe3af' : '#fff6ce')
  for (let i = 0; i < 3; i++)
    for (let x = 0; x < 480; x += 2) {
      const y =
        65 + 21 * i + Math.floor(16 * sin(x / 34 + i) + 9 * sin(x / 19 + 4 * i) + rand() * 3)
      pixel(
        x,
        y,
        2,
        170,
        (night ? ['#7651ac', '#48377e', '#392956'] : ['#79cfd4', '#59aea6', '#308b86'])[i],
      )
    }
  if (id === 11) {
    for (let x = 0; x < 480; x += 17) art.pine(x, 148 + rand() * 20, 28 + rand() * 44)
    for (let k = 2; k >= 0; k--) {
      const top = [162, 92, 25][k]
      for (let x = 0; x < 480; x += 2) {
        const y = top + Math.round(Math.max(0, 89 * k - x) * 0.72 + 4 * sin(x / 23))
        pixel(x, y, 2, 220, '#864639')
        pixel(x, y, 2, 61, '#d29556')
        pixel(x, y, 2, 55, '#548a3e')
        pixel(x, y, 2, 49, '#9fd849')
        pixel(x, y, 2, 6, '#e1f680')
        if (rand() < 0.3) pixel(x, y + 53, 2, 10, '#745035')
      }
    }
    for (let j = 0; j < 10; j++) art.pine(10 + j * 10, 137 - j * 4, 26 + rand() * 26)
    for (let j = 0; j < 3; j++)
      trail([
        [450, 70 + 67 * j],
        [[178, 75, 38][j], 70 + 67 * j],
      ])
    trail([
      [360, 75],
      [447, 93],
      [410, 143],
      [200, 139],
      [76, 155],
      [84, 194],
    ])
    dot(23, 195, 38, 13, '#32bfda')
    for (let j = 0; j < 8; j++) pixel(15 + j * 3, 115, 3, 81, j % 2 ? '#b4ffff' : '#64d1ff')
  } else if (id === 13) {
    pixel(0, 0, 480, 222, '#5eaf59')
    for (let i = 0; i < 85; i++)
      dot(rand() * 480, rand() * 222, 23, 15, rand() < 0.5 ? '#83cb58' : '#a2d858')
    for (let x = 0; x < 480; x += 24) tree(x, 18 + rand() * 17, 1.6)
    for (const x of [0, 460]) for (let y = 30; y < 245; y += 27) tree(x + rand() * 15, y, 1.25)
    for (let j = 0; j < island.length; j++) trail(walk(13, j), j === 2 ? 4 : 7)
    for (let y = 0; y < 222; y++) {
      const x = 112 + Math.floor(8 * sin(y / 28))
      for (const [w, color] of [
        [25, '#166385'],
        [22, '#d2ffff'],
        [20, '#53cce8'],
        [14, '#2ba8de'],
      ] as const)
        pixel(x - w, y, w * 2, 1, color)
    }
    for (let j = 0; j < 5; j++) ball(85 + j * 11, 104 + (j % 2) * 4, 6, 4, '#d2c9a8')
    for (const [x, y] of [
      [41, 60],
      [62, 197],
      [293, 52],
      [440, 112],
    ])
      at(x, y, 1, () => art.item('house'))
    for (const [x, y] of [
      [245, 42],
      [356, 94],
      [45, 165],
      [312, 167],
      [150, 58],
      [289, 190],
    ])
      tree(x, y, 0.8)
  } else {
    if (night) {
      for (let i = 0; i < 120; i++)
        star(rand() * 480, rand() * 138, 1 + Math.floor(rand() * 2), '#ffe19f')
      for (let j = 0; j < 7; j++) {
        const x = 22 + j * 72
        pixel(x, 55, 14, 110, '#44295d')
        pixel(x + 2, 55, 4, 110, '#69489b')
        pixel(x - 4, 51, 22, 7, '#9471b7')
        pixel(x - 6, 49, 26, 3, '#f1bb7c')
      }
      pixel(0, 150, 480, 72, '#44355f')
      for (let y = 152; y < 222; y += 13)
        for (let x = -32; x < 480; x += 48) pixel(x + (y % 2) * 24, y, 46, 11, '#6f518a')
    } else if (water) {
      pixel(0, 108, 480, 114, '#338cc1')
      pixel(0, 110, 480, 36, '#4dcdda')
      for (let i = 0; i < 200; i++)
        pixel(rand() * 480, 108 + rand() * 104, rand() * 17, 2, '#b6ffff88')
      dot(90, 212, 155, 43, '#ffdc86')
      at(34, 134, 1.8, () => art.item('light'))
      at(436, 137, 1.6, () => art.item('dock'))
    } else {
      for (let i = 0; i < 21; i++) tree(i * 25, 119 + rand() * 18, 1.4 + rand() * 0.4)
      pixel(0, 129, 480, 95, '#86c24b')
      for (let i = 0; i < 95; i++) dot(rand() * 480, 143 + rand() * 78, 14, 6, '#a0d557')
      trail(
        [
          [0, 204],
          [124, 179],
          [250, 186],
          [440, 161],
          [480, 140],
        ],
        18,
      )
      for (const x of [15, 450]) tree(x, 157, 3.2)
    }
    for (const [x, y] of [
      [114, 185],
      [350, 169],
    ]) {
      dot(x, y, 85, 19, night ? '#392950' : water ? '#216f9a' : '#558641')
      dot(x, y - 4, 84, 17, night ? '#9267bb' : water ? '#9eeffe' : '#d5eb75')
      dot(x, y - 4, 80, 14, night ? '#7755aa' : water ? '#56b9dc' : '#aad652')
    }
  }
  if (!night && !water)
    for (let i = 0; i < 310; i++) {
      const x = rand() * 480,
        y = (id === 13 ? 0 : 140) + rand() * (id === 13 ? 220 : 82)
      if ((x > 74 && x < 151 && id === 13) || (id === 11 && x < 50)) continue
      pixel(x, y, 2, 2, ['#fff69c', '#ffc1a4', '#ffe786', '#499147'][i % 4])
    }
  if (isParcel(id)) {
    const targets = destinations(id)
    targets.forEach(([x, y], i) => {
      dot(x, y, 23, 5, '#3b4b5266')
      at(x, y, 1.04, () =>
        art.item((id === 11 ? ['house', 'tower', 'tree'] : ['stump', 'bush', 'gap'])[i % 3]),
      )
    })
  }
}
export type Animation = { choice: number; right: boolean; start: number; duration: number }
export type WorldState = {
  p: Player
  low: boolean
  intro: number
  anim: Animation | null
  word: string
  parcel: number
  customer: number
  round: number
  selected: boolean
  finalDrop: boolean
  hover: number
}
export function createWorld(canvas: HTMLCanvasElement, id: number) {
  const c = canvas.getContext('2d')!,
    art = createRenderer(c)
  const { pixel, star, at, ball, dot, text, parcel, monster, wand, outfit, bag } = brush(c)
  const terrain = document.createElement('canvas')
  terrain.width = 960
  terrain.height = 444
  const tctx = terrain.getContext('2d')!
  const bgKey = encounterBgKey(id)
  let terrainMode: 'none' | 'proc' | 'img' = 'none'
  function bakeTerrain(img: HTMLImageElement | null) {
    tctx.clearRect(0, 0, 960, 444)
    if (img) {
      tctx.drawImage(img, 0, 0, 960, 444)
      tctx.save()
      tctx.scale(2, 2)
      const tb = brush(tctx)
      const night = id === 14,
        water = id === 12
      // Subtle dueling ground pads so hero and enemy read crisply against illustrated art
      for (const [x, y] of [
        [114, 185],
        [350, 169],
      ]) {
        tb.dot(x, y, 82, 18, night ? '#26184488' : water ? '#15547a77' : '#35602c66')
        tb.dot(x, y - 3, 76, 14, night ? '#8257cc55' : water ? '#9eeffe55' : '#e6f78c55')
      }
      tctx.restore()
      terrainMode = 'img'
    } else {
      tctx.save()
      tctx.scale(2, 2)
      ground(tctx, id)
      tctx.restore()
      terrainMode = 'proc'
    }
  }
  const delivery = isParcel(id),
    enemy = (id - 10) / 2
  return (now: number, s: WorldState) => {
    const bgImg = bgKey ? getBgImage(bgKey, () => (terrainMode = 'none')) : null
    const desired = bgImg ? 'img' : 'proc'
    if (terrainMode !== desired) bakeTerrain(bgImg)
    const t = s.low ? 0 : now / 1000,
      a = s.anim,
      u = a ? clamp((now - a.start) / a.duration) : 0
    const success = a?.right,
      hit = success ? Math.max(0, 1 - Math.abs(0.66 - u) * 9) : 0
    const intro = s.intro
    const shakeX = !s.low && hit > 0.15 ? Math.round(sin(now * 0.12) * hit * 5) : 0
    const shakeY = !s.low && hit > 0.15 ? Math.round(cos(now * 0.15) * hit * 3) : 0
    c.save()
    c.clearRect(0, 0, 960, 444)
    c.translate(shakeX, shakeY)
    c.drawImage(terrain, 0, 0)
    c.scale(2, 2)
    if (id === 11 || (terrainMode !== 'img' && (id === 10 || id === 12)))
      for (let j = 0; j < 4; j++) {
        const x = ((j * 138 + t * 8) % (id === 11 ? 166 : 550)) - 42
        for (let i = -1; i <= 1; i++)
          dot(x + i * 14, 22 + sin(j) * 9, 15, 10 - i * i * 5, '#ffffff78')
      }
    function hero(x: number, y: number, scale: number, moving = false, flip = 1) {
      dot(x, y + 1, 13 * (scale / 1.4), 3.5 * (scale / 1.4), '#1c173055')
      c.save()
      c.translate(Math.round(x), Math.round(y))
      c.scale(scale * flip, scale)
      art.pet(s.p.pet, moving ? Math.round(sin(t * 22)) : 0, !moving && sin(t * 1.1) > 0.97)
      if (s.p.outfit !== undefined) outfit(s.p.outfit)
      c.restore()
    }
    if (delivery) {
      if (id === 11)
        for (let j = 0; j < 8; j++) pixel(16 + j * 3, 117 + ((j * 16 + t * 46) % 72), 2, 7, 'white')
      for (let j = 0; j < 3; j++)
        at(54 + j * 142 + sin(t + j) * 14, 215 - j * 69, 0.72, () =>
          art.pet([0, 2, 4][j], Math.round(sin(t * 12))),
        )
      destinations(id).forEach(([x, y], i) => {
        if (s.selected || s.hover === i) {
          dot(x, y + 2, 23, 4, s.hover === i ? '#fff' : '#ffe464')
          star(x + 18, y - 21 + sin(t * 5) * 2, 3)
        }
      })
      const pts = a ? walk(id, a.choice) : [base]
      let [x, y] = a ? position(pts, clamp(u * 1.65)) : base
      const prevPt = a ? position(pts, clamp(u * 1.65 - 0.04)) : base
      const flip = a && x < prevPt[0] - 0.2 ? -1 : 1
      hero(x + Math.min(intro, 1) * -48, y, 1.1, !!a || !!intro, flip)
      at(x - 10, y - 10, 0.72, () => bag(s.selected))
      if (a) {
        const sign = x < 360 ? 1 : -1
        if (u > 0.5)
          at(x + sign * 28, y - 4 - (success ? Math.abs(sin(u * 19)) * 6 : 0), 1.15, () =>
            art.pet(success ? s.customer : 2),
          )
        const home = success ? 0 : clamp((u - 0.68) / 0.32)
        at(
          x + sign * (u > 0.58 ? 19 : 4) + (236 - x) * home,
          y - 23 + (246 - y) * home - Math.sin(home * Math.PI) * 42,
          0.9,
          () => parcel(s.parcel),
        )
        if (success && u > 0.57) {
          text('♥', x + sign * 23, y - 42, 17, '#ff768e')
          star(x - 18, y - 24, 6)
        }
      }
    } else {
      const boss = id === 14
      if (boss)
        for (let j = 0; j < (s.low ? 3 : 12); j++) {
          const angle = (j * Math.PI) / 6 + t * 0.42
          text(
            'ㄱㄴㄷㅏㅣㅜㅁㅎㅅㅗㅇㅓ'[j],
            349 + cos(angle) * 99,
            100 + sin(angle) * 81,
            15,
            '#f9dbff',
          )
          dot(((j * 91 + t * 12) % 540) - 25, 159 + sin(j + t) * 12, 53, 7, '#edd9ff22')
        }
      if (id === 12 && !a) {
        for (let i = 0; i < 4; i++) {
          const r = (t * 0.7 + i * 0.25) % 1
          dot(342 - r * 112, 93 - 45 * sin(r * Math.PI) + 124 * r, 4, 5, '#302145')
        }
      }
      const hx = s.finalDrop ? 145 : 108 + 24 * hit - 40 * intro,
        hy = (s.finalDrop ? 79 : 180) + sin(t * 3) * 2
      if (s.p.buddy !== undefined && s.p.buddy >= 0 && !s.finalDrop)
        at(hx - 49, 177, 0.62, () => monster(s.p.buddy!, t))
      hero(hx, hy, s.finalDrop ? 1.55 : 2.35, !!intro || !!hit)
      at(hx + 32, hy - 23, s.finalDrop ? 1.25 : 1.9, () => {
        c.rotate(-0.35 + hit)
        wand()
      })
      if (s.finalDrop) {
        for (const n of [0, 1])
          if (s.p.rewards?.['pet' + n]) {
            at(58 + 40 * n, 83, 0.64, () => monster(n, t))
            if (success)
              for (let j = 0; j < 8; j++)
                star(
                  62 + 40 * n + (230 - 40 * n) * clamp(u * 1.8 - j * 0.03),
                  65 + sin(t * 6 + j) * 9,
                  3,
                  n ? '#e0a6ff' : '#b1ff5f',
                )
          }
        at(339 + hit * 14, 84 + sin(t * 3) * 4, 0.97, () => monster(2, t, hit))
        ball(282, 62, 11, 13, '#8257dc')
        star(282, 62, 6)
        if (a) {
          const [x, y] = choices[a.choice]
          at(x, 190 - 120 * u, 1.4, () => parcel(6))
        }
      } else {
        const y = 159 + sin(t * 3) * 4 - Math.sin(intro * Math.PI) * 60
        at(346 + hit * 22 + intro * 174, y, boss ? 1.63 : 2.65, () =>
          monster(enemy, t, hit, !!a && !success),
        )
        if (!boss)
          for (let j = 0; j < 3; j++)
            text(
              ['말', '뜻', '글'][j],
              345 + cos(t + j * 2) * 91,
              82 + sin(t + j * 2) * 38,
              13,
              '#fff7b6',
            )
        if (boss) {
          for (let j = 0; j < 5 - s.round; j++)
            at(292 + j * 28, 188, 1, () => {
              if (j === 4 - s.round && success && u > 0.64) return
              ball(0, 0, 10, 11, '#8257dc')
              star(0, 0, 5)
            })
        }
      }
      if (a && success) {
        if (s.finalDrop)
          for (let j = 0; j < 18; j++) star(282 + cos(j) * u * 88, 62 + sin(j) * u * 67, 4)
        const color = ['#ff633a', '#77f6ff', '#e3a1ff', '#ffca35'][s.round % 4]
        const f = clamp((u - 0.22) * 2.5)
        if (u < 0.64) {
          for (let j = 0; j < 14; j++)
            star(143 + cos(j * 0.45 + t * 2) * 30, 114 + sin(j * 0.45 + t * 2) * 30, 2, color)
          for (let j = 0; j < 15; j++) {
            const x = 140 + Math.max(0, f - j * 0.018) * 205,
              y = 111 - Math.sin(f * Math.PI) * 25
            switch (s.round % 4) {
              case 0:
                dot(x, y + sin(j + t * 10) * 4, 12 - Math.floor(j * 0.6), 8, '#ff6329')
                dot(x, y, 6, 4, '#ffef57')
                break
              case 1:
                star(x, y + sin(j) * 7, 7, color)
                pixel(x - 1, y - 12, 2, 24, 'white')
                break
              case 2:
                pixel(x, y + sin(j * 2) * 9, 8, 9, color)
                pixel(x, y + sin(j * 2) * 9, 6, 3, 'white')
                break
              default:
                star(x, y + sin(j) * 5, 10, color)
            }
          }
        }
        if (u >= 0.56) {
          if (hit > 0.35 && !s.low)
            dot(349, 112, Math.round(26 + (1 - hit) * 32), Math.round(20 + (1 - hit) * 22), '#fff8c455')
          for (let j = 0; j < (s.low ? 5 : 25); j++) {
            const r = (u - 0.56) * 220
            star(
              349 + cos(j * 4) * r,
              106 + sin(j * 4) * r,
              Math.round(2 + hit * 5),
              j % 2 ? color : 'white',
            )
          }
        }
      } else if (a) {
        for (let i = 0; i < 6; i++)
          dot(153 + i * 4, 116 - u * 55 + sin(i) * 9, Math.round(8 - u * 5), 6, '#c3bbceae')
        text('?', hx, 92, 26)
      }
    }
    if (intro > 0) {
      if (delivery) {
        at(307 + intro * 145, 187 - Math.abs(sin(t * 12)) * 8, 1.9, () => {
          art.pet(4, 1)
          at(-8, -9, 0.8, bag)
        })
        at(263 + intro * 83, 128 - sin(intro * 3) * 55, 1.45, () => parcel(4))
      } else {
        for (const x of [20, 211, 450]) at(x + sin(t * 39) * 5, 214, 1.4, () => art.item('bush'))
        pixel(0, 0, 480, 222, 'rgba(35,16,52,' + sin(intro * 3) * 0.45 + ')')
        text('!', 110 - 40 * intro, 87, 33, '#ffe13e')
      }
    }
    c.restore()
  }
}
