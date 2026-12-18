import { rows, npc } from './data'
let c: CanvasRenderingContext2D,
  t = 0
const ink = '#32253a',
  cream = '#fff5ce',
  gold = '#ffbd39',
  wood = '#99503a',
  sand = '#f0bd72'
function r(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function box(x, y, w, h, f) {
  r(x - 1, y - 1, w + 2, h + 2, ink)
  r(x, y, w, h, f)
}
function oval(x, y, w, h, f) {
  for (let j = -h; j <= h; j += 2) {
    let a = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)))
    r(x - a, y + j, a * 2, 2, f)
  }
}
function line(x, y, X, Y, w, f) {
  let n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
  for (let i = 0; i <= n; i++)
    r(x + ((X - x) * i) / n - w / 2, y + ((Y - y) * i) / n - w / 2, w, w, f)
}
function pet(i, j = 0) {
  let a = [cream, '#f07838', '#ad6945', '#9896b6', '#db8744', '#ffcf87', cream, '#995e46'][i],
    b = i == 6 ? ink : a
  for (let u of [-9, 5]) {
    box(u, -25, 5, i ? 6 : 12, b)
    r(u + 1, -24, 3, 4, '#fa927f')
  }
  box(-7, -11, 14, 9, ['#447bb6', '#995ec6', '#c55540', '#2f9892'][i % 4])
  for (let u of [-6, 2]) box(u, -3 + (j ? (u > 0 ? 1 : -1) : 0), 4, 3, wood)
  if (i === 0) {
    for (let x of [-9, 4]) {
      box(x, -32, 5, 12, cream)
      r(x + 1, -30, 3, 9, '#ff999a')
    }
  }
  box(-9, -21, 18, 11, a)
  r(-7, -22, 14, 13, a)
  r(-7, -14, 14, 5, cream)
  for (let u of [-5, 3]) {
    if (i === 6) r(u - 2, -19, 6, 6, ink)
    r(u, -18, 3, 4, ink)
    r(u, -18, 1, 1, 'white')
    r(u - 1, -13, 3, 1, '#fb9076')
  }
  r(-1, -14, 2, 2, ink)
  box(-7, -9, 14, 2, '#ee5142')
  r(3, -7, 3, 4, gold)
  if (i === 1 || i === 4) {
    for (let k = 0; k < 10; k++) r(-k, -32 + k, k * 2 + 2, 1, i === 1 ? '#674798' : '#25776d')
    box(-11, -23, 23, 2, gold)
    r(-2, -27, 4, 4, gold)
  }
  if (i === 3 || i === 5) box(-11, -25, 22, 4, i === 3 ? wood : '#41aba3')
}
function leaf(x, y, w, h) {
  oval(x, y, w, h, '#204e48')
  oval(x, y - 3, w - 1, h - 2, '#318454')
  oval(x - 2, y - 6, w - 4, h - 5, '#65b646')
  r(x - 5, y - h - 1, 7, 2, '#bddd5f')
}
function item(s: string) {
  switch (s) {
    case 'tree':
      box(-4, -28, 8, 29, wood)
      r(-3, -18, 2, 17, sand)
      leaf(0, -24, 18, 13)
      leaf(-6, -32, 11, 10)
      leaf(5, -35, 12, 11)
      break
    case 'bush':
      for (let i = -1; i <= 1; i++) {
        leaf(i * 11, -7 + i * i * 3, 12, 10)
        r(i * 12, -12, 3, 3, '#ff734d')
      }
      break
    case 'stump':
      for (let k = -1; k <= 1; k++) box(k * 9 - 4, -6, 9, 7, wood)
      box(-10, -14, 20, 14, wood)
      for (let x = -8; x < 10; x += 5) r(x, -12, 2, 10, '#cb7940')
      oval(0, -14, 11, 5, ink)
      oval(0, -14, 10, 4, sand)
      oval(0, -14, 5, 2, wood)
      break
    case 'bridge':
      for (let x of [-16, 13]) {
        box(x, -37, 3, 52, wood)
        for (let y of [-36, -15, 8]) {
          box(x - 1, y - 4, 5, 8, wood)
          r(x - 1, y - 4, 5, 2, sand)
        }
      }
      for (let j = 0; j < 12; j++) {
        box(-12, -35 + j * 4, 24, 3, '#cd7048')
        r(-12, -35 + j * 4, 24, 1, sand)
      }
      break
    case 'road':
    case 'trail':
      for (let i = 0; i < 12; i++) {
        let w = s == 'trail' ? 5 : 15
        r(-w, -35 + i * 4, 2 * w, 4, sand)
        r(-w + 1, -35 + i * 4, w * 2 - 2, 3, '#fadd96')
      }
      break
    case 'stones':
      for (let i = 0; i < 5; i++) {
        oval((i % 2) * 8 - 4, 8 - i * 10, 9, 4, '#435373')
        oval((i % 2) * 8 - 4, 6 - i * 10, 8, 3, '#899aaf')
        oval((i % 2) * 8 - 4, 5 - i * 10, 8, 2, '#d0dfcf')
        r((i % 2) * 8 - 9, 3 - i * 10, 6, 1, cream)
      }
      break
    case 'log':
      box(-5, -34, 10, 46, wood)
      r(-3, -34, 3, 44, '#df9241')
      oval(0, 10, 5, 3, sand)
      break
    case 'rock':
    case 'gap':
      for (let x of s === 'gap' ? [-12, 12] : [0]) {
        oval(x, -6, 10, 11, '#515679')
        r(x - 7, -16, 11, 11, '#9796a3')
        r(x - 6, -17, 8, 3, '#dbd8c5')
      }
      break
    case 'house':
      box(8, -38, 6, 14, wood)
      box(-15, -22, 30, 22, cream)
      box(-4, -13, 8, 13, wood)
      for (let x of [-12, 7]) box(x, -14, 5, 7, '#69c7d9')
      for (let i = 0; i < 14; i++) r(-6 - i, -37 + i, 12 + 2 * i, 2, i % 4 ? '#e95338' : '#af3836')
      box(-20, -23, 40, 2, wood)
      r(-2, -10, 2, 10, '#b96142')
      r(1, -6, 2, 2, gold)
      for (let x of [-12, 7]) {
        r(x, -14, 4, 2, '#c4f3fc')
        r(x + 2, -14, 1, 7, wood)
        r(x, -11, 5, 1, wood)
        box(x - 1, -6, 7, 1, wood)
      }
      box(-6, -2, 12, 3, sand)
      break
    case 'flag':
    case 'sign':
      box(-1, -32, 2, 33, wood)
      if (s == 'flag') {
        r(1, -32, 19, 12, '#e14937')
        r(5, -28, 5, 4, gold)
      } else box(-12, -26, 24, 10, sand)
      break
    case 'tower':
      for (let j = 0; j < 4; j++) {
        oval(0, -4 - j * 8, 15 - j * 3, 5, '#514761')
        oval(-1, -6 - j * 8, 14 - j * 3, 3, '#b4a2a1')
      }
      break
    case 'dock':
      for (let k = 0; k < 8; k++) box(-19, -16 + k * 4, 38, 3, sand)
      for (let x of [-18, 15]) box(x, -23, 4, 40, wood)
      break
    case 'mud':
      oval(0, -9, 32, 18, '#a97a67')
      for (let i = -2; i <= 2; i++)
        oval(10 * i, -10 + Math.sin(i * 6.9) * 8, 4, 2, i % 2 ? '#7f5957' : cream)
      break
    case 'light':
      box(-8, -35, 16, 35, cream)
      r(-8, -24, 16, 9, '#ed6244')
      box(-10, -44, 20, 9, gold)
      box(-13, -47, 26, 3, '#d24a35')
      r(-3, -41, 6, 4, cream)
      break
    case 'torch':
      box(-2, -24, 4, 25, wood)
      oval(0, -28, 8, 12, '#f55729')
      oval(0, -27, 5, 8, gold)
      r(-2, -32, 4, 10, cream)
      break
    case 'crystal':
      for (let i = -12; i <= 12; i++)
        r(-6 + Math.abs(i) / 2, -16 + i, 14 - Math.abs(i), 2, i > 0 ? '#4d8be1' : '#7debef')
      break
    case 'lock':
      box(-8, -29, 16, 20, gold)
      r(-4, -25, 8, 15, ink)
      box(-13, -17, 26, 17, gold)
      oval(0, -12, 4, 4, ink)
      r(-2, -12, 4, 9, ink)
      break
    case 'key':
      box(-6, -32, 12, 11, gold)
      r(-3, -30, 6, 6, ink)
      box(-2, -20, 4, 18, gold)
      r(0, -8, 8, 5, gold)
      break
    case 'ice':
      for (let k = -1; k <= 1; k++)
        for (let j = 0; j < 10; j++)
          r(k * 11 - 5 + j / 2, -50 + j * 2, 11 - j, 2, k ? '#7bdff4' : cream)
      item('chest')
      break
    default:
      box(-14, -17, 28, 17, wood)
      for (let x of [-12, 8]) r(x, -17, 4, 17, gold)
      r(-14, -10, 28, 2, ink)
      box(-2, -11, 5, 5, gold)
  }
}
function at(x, y, f, scale = 1) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  f()
  c.restore()
}
export function icon(el, i, s = '') {
  if (!el) return
  c = el.getContext('2d')
  c.clearRect(0, 0, 64, 64)
  at(32, 57, () => (s ? item(s) : pet(i)), s ? 1 : 1.6)
}
export function spots(m: number) {
  return m >= 3 && m < 6
    ? [
        [75, 170],
        [195, 137],
        [313, 99],
      ]
    : [
        [84, 134],
        [200, 130],
        [316, 134],
      ]
}

function pine(x, y, h) {
  r(x - 2, y - 10, 4, 10, '#673945')
  for (let k = 0; k < 3; k++)
    for (let j = 0; j < h / 2; j++) {
      let w = Math.floor(j * 0.6) + 1
      r(x - w, y - h + k * h * 0.2 + j, 2 * w, 1, ['#386477', '#24576a', '#204657'][2 - k])
      r(x - w, y - h + k * h * 0.2 + j, w, 1, '#38958a')
    }
}
function palm(x, y) {
  for (let j = 0; j < 40; j++) {
    let u = x + Math.sin(j * 0.06) * 6
    r(u, y - j, 6, 1, j % 6 ? '#8d5045' : ink)
    r(u, y - j, 3, 1, '#f5a053')
  }
  for (let k = -2; k <= 2; k++)
    for (let j = 0; j < 24; j++) {
      let v = y - 40 - Math.sin((j / 24) * 3) * 10 - (2 - Math.abs(k)) * j * 0.38
      r(x + 6 + k * j * 0.65, v, 4, 8, '#1a6e62')
      r(x + 6 + k * j * 0.65, v - 2, 4, 5, '#67ba40')
    }
}
function landscape(m: number, home: boolean) {
  const a = Math.floor(m / 3),
    water = m === 0 || a === 2
  let seed = 417 + a,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let sky = c.createLinearGradient(0, 0, 0, 91)
  sky.addColorStop(0, ['#409ff5', '#4384de', '#0ea0f0', '#7564bf', '#171832'][a])
  sky.addColorStop(1, ['#fffbcb', '#bbf2ff', '#fffada', '#ffdaba', '#56488d'][a])
  r(0, 0, 400, 220, sky)
  if (a < 4) {
    oval(345, 30, 20, 20, '#fff8c456')
    oval(345, 30, 15, 15, '#fff9c8')
    for (let j = 0; j < 8; j++) {
      let u = j * 61 - 18,
        v = 17 + rand() * 35
      for (let k = -2; k <= 2; k++) oval(u + k * 9, v, 12, Math.floor(5 + rand() * 10), '#fffcefdf')
    }
    for (let l = 0; l < 2; l++)
      for (let j = 0; j < 7; j++) {
        let x = 74 * j + rand() * 30 - 25,
          h = Math.floor(rand() * 31 + 31) - l * 18 + (a === 1 ? 18 : 0)
        for (let k = 0; k < h; k++) {
          let w = Math.round(k * 1.17 + Math.sin(k * 0.39) * 2)
          r(x - w, 94 - h + k, w * 2, 1, l ? '#3f91a1' : '#6aa6cc')
          r(
            x - w,
            94 - h + k,
            w + Math.sin(k * 0.5) * 4,
            1,
            k < 10 && a === 1 ? '#f9ffff' : l ? '#6cc5af' : '#90cbe3',
          )
        }
      }
  } else {
    for (let j = 0; j < 90; j++) {
      let x = j * 5,
        h = Math.floor(9 + rand() * 34 + Math.cos(x / 13) * 13)
      for (let k = 0; k < h; k++)
        r(x - 8 + k * 0.15, k, Math.max(1, 17 - k * 0.32), 1, j % 3 ? '#302652' : '#221e43')
    }
    for (let j = 0; j < 22; j++) at(j * 20, 80, () => item('crystal'), rand() + 0.4)
  }
  const ground = ['#91cd57', '#92ce5f', '#fbd286', '#73bea1', '#625b97'][a]
  r(0, 78, 400, 142, ground)
  if (a === 1) {
    for (let i = 0; i < 400; i++) {
      let h = 177 - Math.floor((i + 10) / 22) * 7
      r(i, 78, 1, h - 78, '#a0d4ec')
      r(i, h, 1, 220 - h, '#936458')
      r(i, h + 8, 1, 220 - h, i % 14 < 4 ? '#755163' : '#b97e58')
      r(i, h, 1, 6, '#355659')
      r(i, h - 7, 1, 10, ground)
      r(i, h - 7, 1, 3, '#d4ed77')
    }
    for (let j = 0; j < 15; j++)
      pine(26 * j, 166 - Math.floor((26 * j + 10) / 22) * 7, Math.floor(15 + rand() * 26))
  } else if (a !== 2 && a !== 4) {
    for (let j = 0; j < 22; j++) pine(j * 20, 82, 24 + Math.floor(rand() * 25))
    for (let i = 0; i < 20; i++)
      at(i * 22, 79 + rand() * 8, () => item('tree'), 0.54 + rand() * 0.38)
  }
  for (let j = 0; j < 620; j++) {
    let u = rand() * 400,
      v = 79 + rand() * 141
    if (a === 1 && v < 180 - u * 0.32) continue
    r(u, v, 2 + rand() * 4, 1, '#20243d20')
    if (a === 4 || a === 2) {
      r(u, v - 1, 3, 1, '#ffefcd54')
      continue
    }
    r(u, v - 2, 1, 2, '#3a905e')
    r(u + 2, v - 3, 1, 3, '#63a346')
    if (j % 9 === 0) {
      r(u, v - 4, 3, 3, j % 2 ? '#fffbdd' : '#ff8152')
      r(u + 1, v - 3, 1, 1, gold)
    }
  }
  if (water) {
    for (let i = 0; i < 400; i++) {
      let h = Math.floor(Math.sin(i / 23) * 3 + Math.cos(i / 7))
      let top = a === 2 ? 71 : 91 + h
      r(i, top, 1, 140 + h - top, '#269ac9')
      r(i, top, 1, 5, '#1978b1')
      r(i, top, 1, 2, cream)
      r(i, 126 + h, 1, 16, '#4bcec8')
      r(i, 135 + h, 1, 8, '#91ebcc')
      r(i, 140 + h, 1, 3, cream)
    }
    for (let j = 0; j < 105; j++) {
      let u = rand() * 400,
        v = 99 + rand() * 34
      r(u, v, rand() * 9 + 3, 1, j % 3 ? '#fffbd45e' : '#1460ac57')
    }
  }
  if (m === 9) for (let [u, v] of spots(m)) line(200, 171, u, v, 12, sand)
  for (let j = 0; j < 10; j++) {
    let x = j % 2 ? 397 : 3,
      y = 95 + Math.floor(j / 2) * 34
    if (a === 2) {
      if (j === 6 || j === 7) palm(x, y)
      continue
    }
    if (a === 1 && j < 6) continue
    at(x, y, () => item(a === 4 ? 'crystal' : 'tree'), 1.5)
  }
  for (let j = 0; j < 13; j++) {
    let u = j % 2 ? 400 - rand() * 105 : rand() * 103
    at(
      u,
      221 + rand() * 12,
      () => item(a === 4 ? 'crystal' : a === 2 ? 'rock' : 'bush'),
      0.8 + rand(),
    )
  }
  if (!home) {
    spots(m).forEach(([u, v], i) => {
      oval(u, v + 3, 24, 5, '#23233240')
      at(u, v, () => item(rows[m][4].split(' ')[i]), 1.12)
    })
  } else {
    at(71, 126, () => item('house'), 1.6)
    at(325, 125, () => item('house'), 1.35)
  }
}

// Redraw only moving sprites and glints between mission changes.
let background: HTMLCanvasElement,
  sceneKey = ''
export function paint(el, m, p, x, y, time, walking, help, party = [], home = false) {
  const key = m + '-' + home
  if (key !== sceneKey) {
    background = document.createElement('canvas')
    background.width = 400
    background.height = 220
    c = background.getContext('2d')
    landscape(m, home)
    sceneKey = key
  }
  c = el.getContext('2d')
  c.drawImage(background, 0, 0)
  t = time / 600
  let a = Math.floor(m / 3)
  if (m === 0 || a === 2)
    for (let i = 0; i < 30; i++) {
      let u = (i * 47 + t * 5) % 400,
        v = 99 + ((i * 13) % 35)
      r(u, v, 3 + 2 * Math.sin(t * 4 + i), 1, '#e1ffffcc')
    }
  if (!home) {
    let ny = m === 0 ? 83 : 193
    at(44, ny, () => pet(npc[a]))
    box(42, ny - 48, 4, 8, gold)
    box(42, ny - 37, 4, 3, gold)
  }
  for (let q of party) at(q.x, q.y, () => pet(q.pet))
  oval(x, y, 12, 3, '#20243a55')
  at(
    x,
    y + Math.sin(t * 4) * (walking ? 2 : 1),
    () => pet(p, walking && Math.sin(t * 10) > 0 ? 1 : 0),
    1.14,
  )
  for (let j = 0; j < 23; j++) {
    let u = (j * 121 + t * 6) % 400,
      v = ((j * 53) % 220) + Math.sin(t + j) * 4
    if (Math.cos(t * 3 + j) > 0.1) {
      r(u, v, 3, 1, cream)
      r(u + 1, v - 1, 1, 3, cream)
    }
  }
  if (!home)
    spots(m).forEach(([u, v], i) => {
      const highlight = help && +rows[m][5] === i
      // Keep the target number clear of the approaching explorer.
      at(u + 30, v - 5 + (highlight ? 2 * Math.sin(t * 5) : 0), () => {
        if (highlight) oval(0, 0, 12, 12, '#ffec62ac')
        box(-7, -8, 14, 16, highlight ? gold : cream)
        const glyphs = [
          ['010', '110', '010', '010', '111'],
          ['111', '001', '111', '100', '111'],
          ['111', '001', '111', '001', '111'],
        ]
        glyphs[i].forEach((row, y) =>
          [...row].forEach((bit, x) => {
            if (bit === '1') r(x * 2 - 3, y * 2 - 5, 2, 2, ink)
          }),
        )
      })
    })
}
