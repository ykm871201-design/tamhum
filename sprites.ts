type C = CanvasRenderingContext2D
export function brush(c: C) {
  const ink = '#30223f',
    gold = '#ffbd36',
    light = '#fff6c8',
    rose = '#ff8692'
  function pixel(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h) + (h === 1 ? 0.2 : 0))
  }
  function dot(x: number, y: number, w: number, h: number, color: string) {
    for (let j = -h; j <= h; j++) {
      const a = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)))
      pixel(x - a, y + j, a * 2 + 1, 1, color)
    }
  }
  function block(x: number, y: number, w: number, h: number, color: string) {
    pixel(x - 1, y - 1, w + 2, h + 2, ink)
    pixel(x, y, w, h, color)
  }
  function ball(x: number, y: number, w: number, h: number, color: string) {
    dot(x, y, w + 1, h + 1, ink)
    dot(x, y, w, h, color)
  }
  function star(x: number, y: number, n: number, color = light) {
    pixel(x - n, y - 1, n * 2 + 1, 3, color)
    pixel(x - 1, y - n, 3, n * 2 + 1, color)
    pixel(x, y, 1, 1, 'white')
  }
  function text(s: string, x: number, y: number, size: number, color = light) {
    c.font = size + 'px Jua, sans-serif'
    c.textAlign = 'center'
    c.lineWidth = 2
    c.strokeStyle = ink
    c.strokeText(s, x, y)
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  function at(x: number, y: number, scale: number, draw: () => void) {
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.scale(scale, scale)
    draw()
    c.restore()
  }
  function crown(y: number) {
    for (const x of [-8, 0, 8]) {
      block(x - 1, y - 7, 3, 7, gold)
      ball(x, y - 8, 2, 2, light)
    }
    block(-9, y - 3, 19, 5, gold)
    pixel(-8, y - 3, 17, 1, light)
    block(-1, y - 3, 3, 4, '#ea4263')
  }
  function wand() {
    block(-1, -18, 3, 22, '#aa583a')
    pixel(0, -16, 1, 18, gold)
    ball(0, -19, 5, 5, gold)
    dot(0, -19, 4, 4, '#de5827')
    star(0, -19, 6)
  }
  function bag(open = false) {
    block(-6, -14, 12, 8, '#ae5129')
    block(-10, -10, 20, 15, '#a55032')
    block(-8, -9, 16, 13, '#eb9237')
    block(-10, open ? -18 : -11, 20, 8, gold)
    pixel(-8, open ? -17 : -10, 16, 2, light)
    block(-2, -5, 4, 5, light)
    if (open) pixel(-8, -10, 16, 4, ink)
  }
  function outfit(i: number) {
    if (i === 0) at(-8, -6, 0.65, bag)
    if (i === 1) at(12, -6, 0.75, wand)
    if (i === 2) at(0, -23, 0.72, () => crown(0))
    if (i === 3) {
      for (let j = 0; j < 10; j++) {
        pixel(-9 - j * 0.58, -11 + j, 7, 2, ink)
        pixel(-8 - j * 0.58, -11 + j, 5, 1, j === 9 ? gold : '#dc355e')
      }
      block(-6, -11, 12, 2, '#ff637a')
      pixel(-1, -11, 3, 3, gold)
    }
  }
  function monster(id: number, t: number, hurt = 0, laugh = false) {
    c.save()
    const bob = Math.sin(t * 3)
    if (id === 0) {
      const hop = Math.max(0, Math.sin(t * 3))
      c.translate(0, -hop * 6)
      c.scale(1 + hurt * 0.26 - hop * 0.06, 1 - hurt * 0.42 + hop * 0.12)
      c.globalAlpha *= 0.94
      ball(0, -14, 23, 14, '#218a62')
      dot(0, -21, 19, 16, ink)
      dot(0, -21, 18, 15, '#62ce42')
      dot(-2, -21, 15, 14, '#b6ef55')
      dot(0, -14, 22, 13, '#66d34b')
      dot(-1, -16, 20, 12, '#acf45f')
      dot(-8, -27, 6, 3, '#f7ffcd')
      pixel(-15, -22, 3, 3, light)
      pixel(7, -31, 4, 2, light)
      dot(0, -5, 13, 2, '#76cf3a')
      for (let j = 0; j < 4; j++)
        text('ㄱㅏㅅㅜ'[j], -14 + j * 9, -21 - 5 * Math.sin(t + j), 6, '#f8ff94')
    } else if (id === 1) {
      for (let i = 0; i < 8; i++) {
        const a = (i - 3.5) / 3.5
        for (let j = 0; j < 10; j++) {
          const x = a * (9 + j * 2) + Math.sin(t * 4 + i + j * 0.45) * 2,
            y = -15 + j * 1.3 + Math.sin(j * 0.58 + i + t * 4) * 2
          ball(x, y, j > 6 ? 2 : 3, 3, '#9256cd')
          pixel(x - 1, y - 2, 3, 1, '#d5a2ff')
          if (j % 2) pixel(x, y + 1, 2, 1, rose)
        }
      }
      ball(0, -25, 20, 19, '#6438a5')
      dot(0, -27, 19, 16, '#ac68de')
      dot(-4, -31, 14, 11, '#cc87f0')
      dot(-10, -34, 4, 2, '#ffe1f8')
      crown(-41)
      for (let i = 0; i < 4; i++)
        ball(22 + (i % 2) * 5, -20 - ((i * 7 + t * 12) % 24), 1 + (i % 2), 2, '#442668')
      c.translate(0, -7)
    } else {
      for (let j = 0; j < 28; j++) {
        const w = 10 + j * 0.65 + 2 * Math.sin(j * 0.22 + t)
        pixel(-w - 1, j - 30, 2 * w + 3, 2, ink)
        pixel(-w, j - 30, 2 * w, 1, j > 24 ? gold : '#6138a9')
        pixel(-w + 2, j - 30, 5, 1, '#a373ec')
        pixel(-w + 9, j - 30, 4, 1, '#7745c3')
        pixel(-3, j - 30, 6, 1, '#352151')
      }
      ball(0, -39, 23, 19, '#9461df')
      dot(0, -37, 19, 16, '#281c46')
      for (let j = 0; j < 26; j++) {
        const x = 12 - j * 0.44,
          w = 4 + j * 0.85
        pixel(x - w - 1, j - 78, w * 2 + 3, 2, ink)
        pixel(x - w, j - 78, w * 2, 1, j > 19 ? gold : '#7147c7')
        pixel(x - w + 1, j - 78, 4, 1, '#bb86fb')
      }
      block(-30, -53, 61, 5, '#593298')
      pixel(-29, -53, 59, 2, '#de9fff')
      star(-4, -59, 5, gold)
      star(13, -78, 3)
      at(-24, -17 + bob * 2, 0.8, () => {
        block(-12, -4, 24, 11, '#be4c50')
        for (let x of [-10, 1]) {
          block(x, -6, 9, 10, light)
          pixel(x + 1, -3, 6, 1, '#d2915b')
          pixel(x + 1, 0, 6, 1, '#d2915b')
        }
      })
      star(0, -17, 4, gold)
      c.translate(0, -20)
    }
    for (let sign of [-1, 1]) {
      const x = sign * 8
      if (laugh || hurt > 0.35) {
        pixel(x - 2, -16, 5, 2, ink)
        pixel(x, -18, 3, 2, ink)
      } else {
        dot(x, -15, 3, 4, id === 2 ? gold : ink)
        pixel(x - 1, -18, 2, 2, 'white')
      }
      pixel(x + sign * 4 - 2, -11, 5, 2, rose)
    }
    if (id === 1) ball(0, -10, 5, 3, '#ffb3cc')
    dot(0, -10, 4, laugh ? 4 : 2, id === 2 ? gold : ink)
    if (id !== 2) pixel(-2, -10, 5, 2, '#ff788c')
    c.restore()
  }
  function parcel(i: number) {
    if (i === 0) {
      for (let x of [-7, 0, 7]) {
        pixel(x - 3, -15, 4, 7, '#338045')
        pixel(x + 1, -17, 3, 9, '#7bcc32')
        ball(x, -6, 4, 7, '#ff781e')
        pixel(x - 2, -10, 2, 6, '#ffbf49')
      }
      block(-12, -5, 24, 11, '#99523c')
      for (let y of [-4, 1]) pixel(-11, y, 22, 3, '#eaa44e')
      block(-3, -3, 6, 7, light)
      pixel(-1, -2, 2, 4, '#eb5826')
    } else if (i === 1) {
      ball(0, -2, 9, 9, '#af5625')
      dot(0, -2, 8, 7, '#f1a32c')
      block(-7, -12, 14, 4, '#e36d44')
      pixel(-6, -10, 11, 3, gold)
      pixel(3, -8, 2, 5, gold)
      block(-5, -4, 10, 6, light)
      pixel(-2, -3, 4, 4, '#df732b')
    } else if (i === 2) {
      ball(0, -1, 9, 8, '#be8144')
      block(-4, -11, 8, 4, '#f6ce78')
      pixel(-3, -7, 6, 2, '#da464a')
      ball(0, -1, 4, 5, '#eeae50')
      block(-5, -4, 10, 3, '#85432c')
    } else if (i === 3) {
      block(0, -13, 2, 6, '#934732')
      ball(5, -12, 4, 2, '#7ed142')
      for (const x of [-3, 3]) ball(x, -1, 6, 8, '#dc283b')
      dot(-2, -3, 6, 6, '#ff4c42')
      pixel(-6, -6, 3, 3, 'white')
    } else if (i === 4) {
      block(-12, -9, 24, 16, light)
      for (let j = 0; j < 11; j++) for (let k of [-1, 1]) pixel(k * j, -j * 0.7, 2, 2, '#d88956')
      ball(0, 0, 3, 3, '#e34b4b')
    } else if (i === 5) {
      ball(0, -3, 9, 9, '#6550d9')
      dot(-1, -5, 7, 6, '#56cef6')
      star(-3, -6, 4)
      block(-6, 5, 12, 3, gold)
    } else {
      ball(0, -4, 8, 8, '#f38537')
      star(0, -4, 11, gold)
      star(0, -4, 6)
    }
  }
  return { pixel, dot, block, ball, star, text, at, monster, parcel, bag, wand, outfit, crown }
}
