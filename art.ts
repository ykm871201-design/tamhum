import { missions, npc } from './data'
import { getBgImage, preloadBg, sceneBgKey } from './backgrounds'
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

export type PartyMember = { x: number; y: number; pet: number }
export function createRenderer(ctx: CanvasRenderingContext2D) {
  let t = 0
  const ink = '#32253a',
    cream = '#fff5ce',
    gold = '#ffbd39',
    wood = '#99503a',
    sand = '#f0bd72'
  function r(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function box(x: number, y: number, w: number, h: number, f: string | CanvasGradient) {
    r(x - 1, y - 1, w + 2, h + 2, ink)
    r(x, y, w, h, f)
  }
  function oval(x: number, y: number, w: number, h: number, f: string | CanvasGradient) {
    for (let j = -h; j <= h; j += 2) {
      let a = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)))
      r(x - a, y + j, a * 2, 2, f)
    }
  }
  function line(x: number, y: number, X: number, Y: number, w: number, f: string | CanvasGradient) {
    let n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
    for (let i = 0; i <= n; i++)
      r(x + ((X - x) * i) / n - w / 2, y + ((Y - y) * i) / n - w / 2, w, w, f)
  }
  function pet(i: number, j = 0, blink = false) {
    let a = [cream, '#f07838', '#ad6945', '#9896b6', '#db8744', '#ffcf87', cream, '#995e46'][i],
      b = i == 6 ? ink : a
    // Distinct animal tails for richer silhouette
    if (i === 0) oval(-9, -6, 4, 4, cream)
    if (i === 1) {
      oval(-11, -7, 6, 4, '#f07838')
      oval(-14, -8, 3, 2, cream)
    }
    if (i === 3) {
      box(-12, -13, 3, 7, '#9896b6')
      box(-10, -7, 4, 3, '#9896b6')
    }
    if (i === 4) {
      oval(-12, -11, 5, 7, '#db8744')
      oval(-11, -12, 3, 4, '#f6b868')
    }
    if (i === 5) box(-11, -9, 4, 4, '#ffcf87')
    if (i === 7) box(-13, -6, 7, 3, '#7b4936')
    for (let u of [-9, 5]) {
      box(u, -25, 5, i ? 6 : 12, b)
      r(u + 1, -24, 3, 4, '#fa927f')
    }
    const coat = ['#447bb6', '#995ec6', '#c55540', '#2f9892'][i % 4]
    const coatHi = ['#73a8df', '#c48bef', '#ea7e68', '#5cc8c1'][i % 4]
    box(-7, -11, 14, 9, coat)
    r(-6, -10, 12, 2, coatHi)
    for (let u of [-6, 2]) box(u, -3 + (j ? (u > 0 ? 1 : -1) : 0), 4, 3, wood)
    if (i === 0) {
      for (let x of [-9, 4]) {
        box(x, -32, 5, 12, cream)
        r(x + 1, -30, 3, 9, '#ff999a')
      }
    }
    box(-9, -21, 18, 11, a)
    r(-7, -22, 14, 13, a)
    r(-6, -21, 12, 2, '#ffffff45')
    r(-7, -14, 14, 5, cream)
    for (let u of [-5, 3]) {
      if (i === 6) r(u - 2, -19, 6, 6, ink)
      if (blink) {
        r(u, -16, 3, 1, ink)
      } else {
        r(u, -18, 3, 4, ink)
        r(u, -18, 1, 1, 'white')
      }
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
  function leaf(x: number, y: number, w: number, h: number) {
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
        for (let i = 0; i < 14; i++)
          r(-6 - i, -37 + i, 12 + 2 * i, 2, i % 4 ? '#e95338' : '#af3836')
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
      case 'scarecrow':
        box(-2, -40, 4, 41, wood)
        box(-21, -27, 42, 3, sand)
        box(-9, -26, 18, 17, '#c55345')
        for (const d of [-1, 1]) {
          box(d * 14 - 5, -27, 10, 7, '#ee7548')
          r(d * 12, -27, 2, 7, gold)
        }
        for (let x = -8; x <= 8; x += 4) r(x, -9, 2, 5, sand)
        oval(0, -34, 11, 10, ink)
        oval(0, -34, 10, 9, sand)
        for (let x of [-5, 3]) r(x, -35, 2, 3, ink)
        r(-3, -30, 6, 1, wood)
        box(-7, -47, 14, 8, gold)
        box(-14, -41, 28, 3, '#de8638')
        r(-8, -27, 16, 3, '#6c4b9c')
        break
      case 'basket':
        oval(0, -16, 17, 17, ink)
        oval(0, -16, 15, 15, sand)
        oval(0, -16, 12, 13, ink)
        oval(0, -16, 11, 11, '#733c36')
        for (let x of [-9, 0, 9]) {
          oval(x, -17, 6, 6, '#e54d39')
          r(x - 2, -21, 3, 2, cream)
          r(x, -24, 5, 3, '#79b953')
        }
        box(-16, -16, 32, 15, '#b45e37')
        for (let j = 0; j < 3; j++)
          for (let k = -14; k < 13; k += 6) r(k, -13 + j * 4, 5, 3, j % 2 ? gold : sand)
        box(-19, -17, 38, 4, gold)
        break
      case 'cart':
        box(-22, -21, 33, 15, wood)
        box(10, -15, 14, 3, sand)
        for (let y = -20; y < -6; y += 5) r(-21, y, 31, 3, sand)
        for (let x of [-14, 5]) {
          oval(x, -4, 7, 7, ink)
          oval(x, -4, 5, 5, '#855449')
          r(x - 2, -6, 4, 4, cream)
        }
        break
      case 'mill':
        box(-11, -28, 22, 29, cream)
        box(-4, -10, 8, 10, wood)
        for (let j = 0; j < 13; j++) r(-j, -41 + j, 2 * j, 2, '#c13d3f')
        for (let d of [-1, 1])
          for (let e of [-1, 1]) {
            line(0, -28, 18 * d, -28 + 18 * e, 4, ink)
            line(7 * d, -28 + 7 * e, 17 * d, -28 + 17 * e, 7, wood)
            line(7 * d, -28 + 7 * e, 17 * d, -28 + 17 * e, 5, gold)
          }
        box(-3, -31, 6, 6, '#f1643d')
        break
      case 'vane':
        box(-2, -35, 4, 35, '#7599ab')
        box(-8, -3, 16, 4, wood)
        box(-21, -32, 39, 4, gold)
        for (let j = 0; j < 10; j++) {
          r(12 + j, -40 + j, 2, 20 - 2 * j, '#ffae20')
          r(-22 + j, -38 + j * 0.5, 2, 16 - j, '#e7433b')
        }
        oval(0, -36, 4, 4, gold)
        box(-12, -20, 24, 2, '#426f93')
        break
      case 'kite':
        for (let j = -16; j <= 16; j++) {
          const w = Math.round((16 - Math.abs(j)) * 0.84)
          r(-w - 1, -30 + j, 2 * w + 3, 2, ink)
          r(-w, -30 + j, w, 1, j > 0 ? '#ffce3a' : '#e83c48')
          r(1, -30 + j, w, 1, j > 0 ? '#f24e43' : '#49d4e1')
        }
        for (let j = 0; j < 17; j++) {
          let u = 5 * Math.sin(j * 0.4)
          r(u, j - 14, 2, 2, ink)
          if (j % 6 === 2) box(u - 3, j - 14, 7, 2, '#ff7047')
        }
        break
      case 'pine':
        pine(0, 0, 43)
        break
      case 'snowman':
        for (let d of [-1, 1]) line(0, -12, 18 * d, -24, 2, wood)
        for (let [y, w] of [
          [-11, 13],
          [-29, 10],
        ]) {
          oval(0, y, w + 1, w + 1, ink)
          oval(0, y, w, w, '#9bdcf4')
          oval(-1, y - 1, w - 2, w - 2, '#fff')
        }
        for (let x of [-5, 3]) r(x, -31, 2, 3, ink)
        r(0, -27, 8, 2, '#ff8534')
        box(-10, -22, 20, 4, '#ed373b')
        r(4, -21, 4, 11, '#ed373b')
        box(-7, -46, 14, 8, '#3f5787')
        box(-11, -40, 22, 3, ink)
        r(-1, -13, 3, 3, ink)
        r(-1, -7, 3, 3, ink)
        break
      case 'sled':
        for (let y of [-8, -1]) {
          box(-21, y, 38, 2, '#638099')
          line(16, y + 1, 22, y - 6, 3, ink)
        }
        for (let x of [-15, 9]) box(x, -14, 4, 12, wood)
        box(-20, -18, 38, 6, '#df3d3b')
        r(-19, -18, 36, 2, '#ff9861')
        line(17, -16, 24, -28, 2, wood)
        break
      case 'mittens':
        for (const x of [-10, 10]) {
          oval(x, -21, 8, 12, ink)
          oval(x, -21, 7, 11, '#f54953')
          box(x - 7, -20, 14, 13, '#e83345')
          oval(x * 0.33, -16, 4, 6, ink)
          oval(x * 0.33, -16, 3, 5, '#f54953')
          r(x - 4, -21, 9, 2, cream)
          r(x, -25, 2, 9, cream)
          box(x - 7, -8, 14, 6, cream)
        }
        break
      case 'crescent':
      case 'sun':
      case 'fullmoon':
      case 'dipper':
        box(-22, -40, 44, 40, '#252450')
        r(-20, -38, 40, 1, '#957dcc')
        if (s === 'dipper') {
          const dots = [
            [-17, -29],
            [-10, -31],
            [-4, -27],
            [0, -21],
            [3, -10],
            [16, -12],
            [15, -23],
            [0, -21],
          ]
          dots.forEach(([x, y], i) => {
            if (i) line(...(dots[i - 1] as [number, number]), x, y, 1, '#85bdf8')
          })
          for (let [x, y] of dots) {
            r(x - 2, y, 5, 1, gold)
            r(x, y - 2, 1, 5, gold)
            r(x - 1, y - 1, 3, 3, cream)
          }
        } else {
          if (s === 'sun')
            for (let k = 0; k < 8; k++)
              line(
                12 * Math.cos((k * Math.PI) / 4),
                -20 + 12 * Math.sin((k * Math.PI) / 4),
                16 * Math.cos((k * Math.PI) / 4),
                -20 + 16 * Math.sin((k * Math.PI) / 4),
                2,
                gold,
              )
          oval(
            0,
            -20,
            s === 'sun' ? 10 : 14,
            s === 'sun' ? 10 : 14,
            s === 'sun' ? '#ff9a28' : '#fff7b0',
          )
          if (s === 'crescent') oval(-5, -22, 14, 14, '#252450')
          if (s === 'fullmoon') {
            oval(4, -15, 4, 4, '#e5c581')
            oval(-6, -23, 3, 3, '#e5c581')
          }
        }
        break
      case 'scope':
        for (let x of [-13, 0, 13]) line(0, -23, x, 0, 3, ink)
        line(-19, -17, 18, -38, 7, ink)
        line(-12, -21, 16, -37, 10, '#6b388b')
        line(-10, -24, 16, -39, 3, '#b08bef')
        for (let x of [-12, 13, 18]) line(x - 3, -32 - x * 0.55, x + 3, -22 - x * 0.55, 4, gold)
        oval(20, -38, 4, 7, ink)
        oval(20, -38, 3, 6, '#78edfe')
        break
      case 'book':
        box(-15, -33, 29, 32, '#b4413c')
        box(-15, -6, 29, 6, cream)
        box(-15, -33, 4, 33, wood)
        box(-6, -27, 15, 12, gold)
        r(-4, -25, 11, 8, '#326693')
        break
      case 'scroll':
        box(-11, -36, 22, 32, '#ffdf99')
        for (let y of [-37, -7]) {
          box(-16, y, 32, 7, sand)
          r(-16, y + 1, 32, 2, cream)
          box(-19, y + 1, 4, 5, wood)
          box(15, y + 1, 4, 5, wood)
        }
        for (let j = 0; j < 4; j++) r(-7, -26 + j * 4, 14 - (j % 2) * 5, 2, '#985138')
        break
      case 'quill':
        for (let j = 0; j < 27; j++) {
          let w = Math.floor(9 * Math.sin((Math.PI * j) / 27))
          r(17 - j - w, -44 + j, 2 * w + 1, 2, ink)
          r(17 - j - w + 1, -44 + j, w, 1, '#79e0d9')
          r(18 - j, -44 + j, w - 1, 1, cream)
        }
        line(-14, -8, 13, -38, 2, ink)
        box(-20, -12, 17, 12, '#363674')
        box(-18, -15, 13, 4, gold)
        r(-18, -8, 4, 5, '#8eabea')
        break
      case 'crown':
        for (let j = -18; j <= 18; j++) {
          let h = Math.max(33 - Math.abs(j), 30 - (18 - Math.abs(j)))
          r(j, -h, 1, h, ink)
          if (Math.abs(j) < 18) r(j, 2 - h, 1, h - 4, gold)
        }
        for (let x of [-18, 0, 18]) {
          oval(x, x === 0 ? -33 : -30, 4, 4, ink)
          oval(x, x === 0 ? -33 : -30, 3, 3, cream)
        }
        box(-18, -7, 36, 6, '#ff9326')
        box(-4, -20, 8, 9, '#e92f4f')
        r(-3, -19, 3, 3, cream)
        for (let x of [-13, 10]) box(x, -16, 4, 5, '#37b9ea')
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
  function at(x: number, y: number, f: () => void, scale = 1) {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.scale(scale, scale)
    f()
    ctx.restore()
  }
  function icon(i: number, s: string) {
    ctx.clearRect(0, 0, 64, 64)
    at(32, 57, () => (s ? item(s) : pet(i)), s ? 1 : 1.6)
  }
  function pine(x: number, y: number, h: number) {
    r(x - 2, y - 10, 4, 10, '#673945')
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < h / 2; j++) {
        let w = Math.floor(j * 0.6) + 1
        r(x - w, y - h + k * h * 0.2 + j, 2 * w, 1, ['#386477', '#24576a', '#204657'][2 - k])
        r(x - w, y - h + k * h * 0.2 + j, w, 1, '#38958a')
      }
  }
  function palm(x: number, y: number) {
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
  function secondChapter(a: number, rand: () => number) {
    const palette = [
      ['#f36f60', '#fff3a1', '#eab753', '#ffe187'],
      ['#52b9ef', '#dffffb', '#a3d557', '#d6e976'],
      ['#7399db', '#ffe4fa', '#cee9fa', '#fff'],
      ['#19103e', '#876cb8', '#494682', '#64639e'],
      ['#271e3b', '#9b4c50', '#9c5d45', '#c48357'],
    ][a - 5]
    const sky = ctx.createLinearGradient(0, 0, 0, 97)
    sky.addColorStop(0, palette[0])
    sky.addColorStop(1, palette[1])
    r(0, 0, 400, 100, sky)
    r(0, 93, 400, 127, palette[2])
    if (a < 8) {
      oval(337, 32, 21, 21, '#ffffc750')
      oval(337, 32, 16, 16, '#fff9d0')
      for (let i = 0; i < 8; i++) {
        let x = i * 58,
          y = 16 + rand() * 35
        oval(x, y, 22, 5, '#fff5ebbd')
        oval(x - 5, y - 5, 10, 7, '#fff5ebbd')
      }
      for (let i = 0; i < 9; i++) {
        const x = i * 56
        if (a === 7) {
          for (let j = 0; j < 60; j++) {
            r(x - j, 34 + j, 2 * j, 1, j < 16 ? 'white' : '#99b1e3')
            r(x, 34 + j, j, 1, j < 16 ? '#dcefff' : '#7889c9')
          }
        } else oval(x, 94, 48, Math.floor(19 + rand() * 24), a === 5 ? '#d8794f' : '#58ac7d')
      }
    }
    if (a === 5) {
      for (let i = 0; i < 14; i++) {
        let u = i * 32,
          y = 88 + rand() * 8
        box(u - 3, y - 28, 7, 28, wood)
        for (let k = -1; k <= 1; k++) {
          oval(u + 11 * k, y - 38 + 7 * Math.abs(k), 14, 14, '#993e30')
          oval(u + 11 * k, y - 41 + 7 * Math.abs(k), 13, 12, i % 2 ? '#ed672d' : '#ffa931')
        }
        for (let k = 0; k < 7; k++) {
          let x = u + rand() * 32 - 16,
            v = y - 26 - rand() * 19
          oval(x, v, 3, 3, '#b52b21')
          r(x - 1, v - 2, 2, 2, cream)
        }
      }
    } else if (a === 6) {
      for (let i = 0; i < 12; i++) at(i * 36, 94, () => item('house'), 0.5 + rand() * 0.3)
      for (let y of [82, 88]) box(0, y, 400, 3, sand)
      for (let x = 0; x < 400; x += 18) box(x, 78, 4, 18, cream)
    } else if (a === 7) {
      // Enhanced Snow Hill: frosted snowdrifts and snow-capped pines
      for (let j = 0; j < 22; j++) {
        let x = j * 20
        const h = 26 + Math.floor(rand() * 16)
        pine(x, 94, h)
        r(x - 2, 94 - h, 4, 3, '#eef9ff')
        oval(x, 93, 22, 6, '#ffffff')
      }
      for (let j = 0; j < 6; j++) oval(j * 82 + 20, 108 + (j % 2) * 18, 56, 12, '#e4f4ff')
      for (let j = 0; j < 4; j++) oval(j * 115 + 45, 180 + (j % 2) * 14, 70, 14, '#eef8ff')
    } else if (a === 8) {
      for (let j = 0; j < 150; j++) {
        let x = rand() * 400,
          y = rand() * 80
        r(x, y, 1, 1, cream)
        if (j % 7 === 0) {
          r(x - 2, y, 5, 1, cream)
          r(x, y - 2, 1, 5, cream)
        }
      }
      for (let i = 0; i < 18; i++) oval(i * 25, 92, 30, 12 + Math.floor(rand() * 16), '#292553')
      for (let x of [39, 361]) {
        oval(x, 59, 29, 29, ink)
        oval(x, 57, 27, 26, '#6a7bba')
        r(x - 4, 30, 8, 32, '#28264b')
        box(x - 24, 58, 48, 34, '#d9b779')
        for (let u = -15; u <= 15; u += 15) box(x + u - 3, 66, 6, 18, '#494176')
        box(x - 30, 55, 60, 5, gold)
      }
    } else {
      // Grand arched cathedral window in center of Royal Library
      for (let x = 0; x < 400; x += 50) {
        if (x === 150 || x === 200) continue
        box(x, 0, 48, 94, '#50283a')
        for (let y = 23; y < 94; y += 23) {
          for (let k = 3; k < 46; k += 6) {
            const h = Math.floor(10 + rand() * 10)
            const col = ['#548697', '#cb5240', '#658155', '#9877aa', '#d68936'][
              Math.floor(rand() * 5)
            ]
            r(x + k, y - h, 5, h, col)
            r(x + k, y - 5, 5, 1, gold)
          }
          box(x, y, 49, 3, wood)
        }
        r(x, 0, 3, 95, sand)
      }
      box(152, 6, 96, 88, '#3b2444')
      oval(200, 38, 42, 32, '#ffd87c55')
      box(160, 12, 80, 78, '#7357a8')
      r(164, 16, 72, 70, '#ffdf8e44')
      for (let gx = 180; gx <= 220; gx += 20) r(gx, 12, 3, 78, '#3b2444')
      for (let gy = 36; gy <= 66; gy += 24) r(160, gy, 80, 3, '#3b2444')
      // Warm sunbeams streaming onto the royal floor
      for (let j = 0; j < 90; j++) r(160 - j * 0.4, 92 + j, 80 + j * 0.8, 1, '#fff2b018')
      for (let x of [50, 350]) {
        box(x - 2, 0, 4, 40, wood)
        oval(x, 44, 24, 24, '#ffbe4e30')
        oval(x, 44, 14, 14, '#ffbe4e5c')
        box(x - 7, 33, 14, 19, gold)
        box(x - 4, 36, 8, 13, cream)
      }
      for (let y = 96; y < 220; y += 12) {
        r(0, y, 400, 1, '#673c40')
        for (let x = (y % 24) * 2; x < 400; x += 56) r(x, y, 1, 12, '#673c40')
      }
    }
    for (let j = 0; j < 250; j++) {
      let x = rand() * 400,
        y = 97 + rand() * 122
      r(x, y, rand() * 5 + 1, 1, palette[3])
      if (a < 7 && j % 6 === 0) {
        r(x, y - 3, 1, 4, '#4a924d')
        r(x - 1, y - 6, 4, 4, j % 3 ? '#fff4ab' : '#f66936')
      }
    }
    if (a >= 8) {
      for (let j = 0; j < 130; j++) {
        let w = 28 + Math.floor(j * 0.4)
        r(200 - w, 93 + j, w * 2, 1, a === 8 ? '#635394' : '#a52e4f')
        for (let d of [-1, 1]) r(200 + d * (w - 2), 93 + j, 2, 1, a === 8 ? '#90bcf7' : gold)
      }
    }
    for (let x of [2, 398])
      for (let y of [116, 168, 219]) {
        if (a === 7) {
          pine(x, y, 52)
          oval(x, y, 23, 5, 'white')
        } else if (a === 9) {
          box(x - 12, y - 52, 24, 51, wood)
          box(x - 15, y - 5, 30, 5, gold)
          r(x - 4, y - 49, 8, 44, sand)
        } else at(x, y, () => item(a === 8 ? 'crystal' : 'bush'), 1.4)
      }
  }
  function landscape(m: number, home: boolean) {
    const a = Math.floor(m / 3),
      water = m === 0 || a === 2
    let seed = 417 + a,
      rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    if (a >= 5) secondChapter(a, rand)
    else {
      let sky = ctx.createLinearGradient(0, 0, 0, 91)
      sky.addColorStop(0, ['#409ff5', '#4384de', '#0ea0f0', '#7564bf', '#171832'][a])
      sky.addColorStop(1, ['#fffbcb', '#bbf2ff', '#fffada', '#ffdaba', '#56488d'][a])
      r(0, 0, 400, 220, sky)
      if (a < 4) {
        oval(345, 30, 20, 20, '#fff8c456')
        oval(345, 30, 15, 15, '#fff9c8')
        for (let j = 0; j < 8; j++) {
          let u = j * 61 - 18,
            v = 17 + rand() * 35
          for (let k = -2; k <= 2; k++)
            oval(u + k * 9, v, 12, Math.floor(5 + rand() * 10), '#fffcefdf')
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
    }
    if (!home) {
      spots(m).forEach(([u, v], i) => {
        oval(u, v + 3, 24, 5, '#23233240')
        at(u, v, () => item(missions[m][4].split(' ')[i]), 1.12)
      })
    } else {
      at(71, 126, () => item('house'), 1.6)
      at(325, 125, () => item('house'), 1.35)
    }
  }

  function propsOverlay(m: number, home: boolean, hasImage: boolean) {
    if (hasImage && m === 9) {
      for (let [u, v] of spots(m)) {
        line(200, 174, u, v, 14, '#8d6f4988')
        line(200, 174, u, v, 10, '#f3d189cc')
      }
    }
    if (!home) {
      spots(m).forEach(([u, v], i) => {
        oval(u, v + 3, 25, 5, '#1d182d52')
        at(u, v, () => item(missions[m][4].split(' ')[i]), 1.14)
      })
    } else {
      oval(71, 128, 30, 6, '#1d182d44')
      oval(325, 127, 26, 5, '#1d182d44')
      at(71, 126, () => item('house'), 1.6)
      at(325, 125, () => item('house'), 1.35)
    }
  }

  // Redraw only moving sprites and glints between mission changes.
  function draw(
    background: HTMLCanvasElement,
    m: number,
    p: number,
    x: number,
    y: number,
    time: number,
    walking: number,
    help: boolean,
    party: PartyMember[],
    home: boolean,
    facing = 1,
    hoverSpot = -1,
    missFlash = 0,
  ) {
    ctx.drawImage(background, 0, 0)
    ctx.save()
    ctx.scale(2, 2)
    t = time / 600
    let a = Math.floor(m / 3)
    if (a === 7 || a === 5)
      for (let j = 0; j < 34; j++) {
        const u = (j * 113 + Math.sin(t + j) * 6 + 400) % 400,
          v = (j * 71 + t * 10) % 218
        r(u, v, a === 5 ? 3 : 2, 2, a === 5 ? '#ff9d42' : '#ffffffd8')
      }
    if (a === 3)
      for (let j = 0; j < 6; j++) {
        const u = ((j * 89 + t * 9) % 480) - 40
        oval(u, 118 + (j % 3) * 34 + Math.sin(t + j) * 3, 38, 6, '#e7f2ff2a')
      }
    if (m === 0 || a === 2)
      for (let i = 0; i < 30; i++) {
        let u = (i * 47 + t * 5) % 400,
          v = (m === 0 ? 114 : 96) + ((i * 13) % 28)
        r(u, v, 3 + 2 * Math.sin(t * 4 + i), 1, '#e8ffffcc')
      }
    if (!home && hoverSpot >= 0) {
      const target = spots(m)[hoverSpot]
      if (target) {
        const [u, v] = target
        oval(u, v + 3, 28 + Math.sin(t * 7) * 2, 7, '#ffe6687a')
        oval(u, v + 3, 21, 5, '#fff9c4a8')
      }
    }
    if (!home) {
      let ny = m === 0 ? 83 : 193
      oval(44, ny + 1, 11, 3, '#1d182d52')
      at(44, ny + Math.sin(t * 2.4) * 0.8, () => pet(npc[a], 0, Math.sin(t * 0.85) > 0.97))
      box(42, ny - 48 + Math.sin(t * 4) * 1.5, 4, 8, gold)
      box(42, ny - 37 + Math.sin(t * 4) * 1.5, 4, 3, gold)
    }
    for (let q of party) {
      oval(q.x, q.y + 1, 10, 3, '#1d182d4a')
      at(q.x, q.y, () => pet(q.pet, 0, Math.sin(t * 0.7 + q.pet) > 0.97))
    }
    const shakeX = missFlash > 0 ? Math.sin(missFlash * 28) * 3 : 0
    oval(x + shakeX, y + 1, 13, 3.5, '#1d182d5e')
    ctx.save()
    ctx.translate(Math.round(x + shakeX), Math.round(y + Math.sin(t * 4) * (walking ? 2.2 : 1)))
    ctx.scale(1.14 * facing, 1.14)
    pet(p, walking && Math.sin(t * 10) > 0 ? 1 : 0, !walking && Math.sin(t * 0.9 + p) > 0.975)
    ctx.restore()
    if (missFlash > 0) {
      const qy = y - 40 - (1 - missFlash) * 8
      oval(x, qy, 8, 8, '#fff7dbdd')
      r(x - 1, qy - 4, 3, 2, '#c83b36')
      r(x + 1, qy - 2, 2, 2, '#c83b36')
      r(x - 1, qy, 2, 2, '#c83b36')
      r(x - 1, qy + 3, 2, 2, '#c83b36')
    }
    for (let j = 0; j < 23; j++) {
      let u = (j * 121 + t * 6) % 400,
        v = ((j * 53) % 220) + Math.sin(t + j) * 4
      if (Math.cos(t * 3 + j) > 0.1) {
        r(u, v, 3, 1, a === 4 ? '#9bf5ff' : cream)
        r(u + 1, v - 1, 1, 3, a === 4 ? '#9bf5ff' : cream)
      }
    }
    if (!home)
      spots(m).forEach(([u, v], i) => {
        const highlight = (help && +missions[m][5] === i) || hoverSpot === i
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
    ctx.restore()
  }
  return { icon, draw, landscape, propsOverlay, pet, item, at, pine }
}
function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  return createRenderer(ctx)
}
export function icon(el: HTMLCanvasElement, i: number, s = '') {
  renderer(el).icon(i, s)
}
export function createScene(el: HTMLCanvasElement) {
  const background = document.createElement('canvas')
  background.width = 800
  background.height = 440
  const bgCtx = background.getContext('2d')!
  const terrain = createRenderer(bgCtx),
    foreground = renderer(el)
  let sceneKey = ''
  return (
    m: number,
    p: number,
    x: number,
    y: number,
    time: number,
    walking: number,
    help: boolean,
    party: PartyMember[],
    home: boolean,
    facing = 1,
    hoverSpot = -1,
    missFlash = 0,
  ) => {
    const bgKey = sceneBgKey(m, home)
    const bgImg = bgKey ? getBgImage(bgKey, () => (sceneKey = '')) : null
    if (home) preloadBg(sceneBgKey(m, false))
    else {
      preloadBg(sceneBgKey(m + 1, false))
      preloadBg(sceneBgKey((Math.floor(m / 3) + 1) * 3, false))
    }
    const key = m + '-' + home + '-' + (bgImg ? 'img' : 'proc')
    if (key !== sceneKey) {
      bgCtx.clearRect(0, 0, 800, 440)
      if (bgImg) {
        bgCtx.drawImage(bgImg, 0, 0, 800, 440)
        bgCtx.save()
        bgCtx.scale(2, 2)
        terrain.propsOverlay(m, home, true)
        bgCtx.restore()
      } else {
        bgCtx.save()
        bgCtx.scale(2, 2)
        terrain.landscape(m, home)
        bgCtx.restore()
      }
      sceneKey = key
    }
    foreground.draw(
      background,
      m,
      p,
      x,
      y,
      time,
      walking,
      help,
      party,
      home,
      facing,
      hoverSpot,
      missFlash,
    )
  }
}
