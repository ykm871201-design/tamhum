import { test, expect, type Page } from '@playwright/test'
import { rows, missions, wordIds, seals, areas } from '../data'
import { toggleRun, clock, validRoom, introSlide } from '../logic'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const click = (page: Page, name: string) => button(page, name).click()
async function capture(page: Page, name: string) {
  if (!process.env.SHOTS) return
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: process.env.SHOTS + '/' + name + '.png',
    animations: 'disabled',
    fullPage: true,
  })
}
test('만료 후 정지, 재개, 무제한 수업', () => {
  const pause = toggleRun({ status: 'run', end: 5000 }, 6000)
  const run = toggleRun(pause, 7000)
  expect(run.end).toBeTruthy()
  expect(clock(run, 8000)).toBe(0)
  expect(toggleRun(toggleRun({ status: 'run', end: 0 }, 8000), 9000).end).toBe(0)
})
test('도감, 사전, 30개 미션, 이어하기', async ({ page }) => {
  test.setTimeout(120000)
  let errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await capture(page, 'home')
  await click(page, '혼자 연습하기')
  await capture(page, 'pets')
  await click(page, '전체 탐험 · 30개')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '숲으로 출발')
  await expect(button(page, '징검다리')).toBeVisible()
  await capture(page, 'forest')
  await page.keyboard.press('1')
  await expect(page.getByRole('status')).toContainText('편지를 다시')
  await click(page, '징검다리')
  await click(page, '책갈피')
  await capture(page, 'book')
  await page.keyboard.press('Escape')
  await click(page, '도감 1')
  await expect(page.locator('.list button')).toHaveCount(1)
  await page.keyboard.press('Escape')
  for (let i = 0; i < 30; i++) {
    await expect(button(page, missions[i][0])).toBeVisible()
    if (i % 3 === 0 && i) await capture(page, 'area' + i)
    if (!i) {
      const box = await page.locator('.field').boundingBox()
      if (!box) throw Error('Missing game canvas')
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.52)
    } else await page.keyboard.press(String(+missions[i][5] + 1))
    const seal = seals[Math.floor(i / 3)]
    if (seal && i % 3 === 2) {
      await expect(page.getByRole('dialog', { name: '낱말 봉인' })).toBeVisible()
      if (i === 17) {
        await capture(page, 'seal')
        await click(page, '수레')
        await expect(page.locator('.seal [role=status]')).toContainText('다시')
      }
      if (i === 17) await page.keyboard.press('1')
      else await click(page, seal.answer)
    }
    await click(page, i % 3 === 2 ? '조각 모으기' : '다음 편지')
    if (i === 5 || i === 20) {
      await page.reload()
      await click(page, '혼자 연습하기')
      await click(page, '이어하기')
    }
  }
  await expect(page.getByText(/황금사전의 수호자/)).toBeVisible()
  expect(errors).toEqual([])
})
test('교사와 학생 탭의 수업 제어 및 투표', async ({ page, context }) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await click(page, '방 만들기')
  await expect(page.getByText('참여 화면')).toBeVisible()
  const child = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await child
  await student.getByLabel('번호 또는 별명').fill('단풍')
  await click(student, '입장하기')
  await expect(page.locator('table')).toContainText('단풍')
  await capture(page, 'class')
  await click(page, '입장 잠금')
  const other = await context.newPage()
  await other.goto(student.url())
  await other.getByLabel('번호 또는 별명').fill('새 친구')
  await click(other, '입장하기')
  await expect(other.getByRole('alert')).toBeVisible()
  await other.close()
  await student.reload()
  await click(student, '입장하기')
  await expect(student.getByText(/선생님을 기다려요/)).toBeVisible()
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  await expect(button(student, '징검다리')).toBeVisible()
  await click(student, '징검다리')
  await expect(page.locator('table')).toContainText('도감 1')
  await student.keyboard.press('Escape')
  await click(page, '일시정지')
  await expect(student.getByText(/잠시 탐험/)).toBeVisible()
  await click(page, '계속하기')
  await expect(student.getByText(/잠시 탐험/)).toBeHidden()
  await click(page, '수업 정리')
  await click(student, '징검다리')
  await expect(page.getByText(/징검다리 1명 \/ 1표/)).toBeVisible()
  await click(page, '방 삭제')
  await click(page, '확인')
  await expect(button(page, '혼자 연습하기')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('lastRoom'))).toBeNull()
  await expect(student.getByRole('dialog')).toContainText('방이 종료되었거나 탐험대에서 나왔어요.')
  await click(student, '처음으로')
  await expect(button(student, '혼자 연습하기')).toBeVisible()
})
test('세로 화면, 잘못된 저장값 복구', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    localStorage.solo = '{'
    localStorage.marks = '{'
  })
  await page.goto('/')
  await capture(page, 'phone')
  await click(page, '혼자 연습하기')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '숲으로 출발')
  await capture(page, 'mobile-field')
  await click(page, '작은 사전')
  await page.getByLabel('낱말 찾기').fill('징검')
  await expect(page.locator('.list button')).toHaveCount(1)
  await page.locator('.list button').click()
  await capture(page, 'mobile-book')
  await click(page, '닫기')
  await expect(button(page, '도감 1')).toBeVisible()
})
test('지역과 진행 단계 검증', () => {
  const room = {
    locked: false,
    owner: 'teacher',
    title: '교실',
    groups: 0,
    levels: [2],
    status: 'run',
  }
  expect(validRoom(room)).toBe(true)
  expect(validRoom({ ...room, levels: [] })).toBe(false)
  expect(validRoom({ ...room, players: { student: { name: '단풍', pet: 1, step: 0.5 } } })).toBe(
    false,
  )
  expect(validRoom({ ...room, levels: [10] })).toBe(false)
})
test('기존 1부 완주 도감과 책갈피를 보존하고 2부에서 이어하기', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.solo = JSON.stringify({
      name: '토끼',
      pet: 0,
      step: 15,
      found: { 15: true },
      intro: false,
    })
    localStorage.marks = JSON.stringify({ 15: true })
  })
  await page.reload()
  await click(page, '혼자 연습하기')
  await click(page, '이어하기')
  await click(page, '허수아비')
  await expect(page.locator('article h2')).toHaveText('허수아비')
  await expect(page.locator('.book h2 small')).toHaveText('2/65')
  await click(page, '닫기')
  await click(page, '도감 2')
  await page.locator('.list button').first().click()
  await expect(page.locator('article h2')).toHaveText('가랑비')
  await expect(button(page, '책갈피 해제')).toBeVisible()
})
test('2부만 선택한 교실의 힌트, 이동, 낱말 집계, 투표', async ({ page, context }) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await page.getByLabel('게임 구성').selectOption('basic')
  await click(page, '2부 선택')
  await expect(page.getByText('지역 5곳 · 미션 15개')).toBeVisible()
  await click(page, '방 만들기')
  const child = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await child
  await student.getByLabel('번호 또는 별명').fill('별빛')
  await click(student, '입장하기')
  await expect(page.locator('table')).toContainText('별빛')
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  await expect(button(student, '허수아비')).toBeVisible()
  const hint = page.locator('select').filter({ hasText: '왕관 힌트' })
  await hint.selectOption({ label: '왕관 힌트' })
  await expect(hint).toHaveValue('14')
  await page.locator('.regions section').last().getByRole('button').click()
  await click(page, '확인')
  await click(student, '두루마리')
  await expect(page.getByText(/두루마리 1명/)).toBeVisible()
  await click(page, '수업 정리')
  await click(student, '왕관')
  await expect(page.getByText(/왕관 0명 \/ 1표/)).toBeVisible()
})
test('지역마다 미션 3개, 새 관문마다 정답 1개, 사전 번호 보존', () => {
  expect(areas).toHaveLength(10)
  expect(rows).toHaveLength(65)
  expect(missions).toHaveLength(30)
  expect(new Set(rows.map((r) => r[0])).size).toBe(65)
  for (const [i, row] of missions.entries()) {
    expect(wordIds[i]).toBe(i < 15 ? i : i + 35)
    expect(row[3].split(row[0])).toHaveLength(2)
    expect(row[4].split(' ')).toHaveLength(3)
    expect(row[5]).toMatch(/^[012]$/)
  }
  for (let a = 5; a < 10; a++)
    expect(missions.slice(a * 3, a * 3 + 3).filter((r) => r[0] === seals[a].answer)).toHaveLength(1)
})
test('세로 화면에서 2부를 바로 시작하고 지도 확인', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await click(page, '혼자 연습하기')
  await click(page, '2부부터 · 15개')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '과수원으로 출발')
  await expect(button(page, '허수아비')).toBeVisible()
  await click(page, '지도')
  await expect(page.locator('.route li')).toHaveCount(5)
  await capture(page, 'part2-map')
  await page.keyboard.press('Escape')
  await page.reload()
  await click(page, '혼자 연습하기')
  await click(page, '이어하기')
  await expect(button(page, '허수아비')).toBeVisible()
})
test('다중 초성으로 작은 사전 찾기', async ({ page }) => {
  await page.goto('/')
  await click(page, '혼자 연습하기')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '숲으로 출발')
  await click(page, '작은 사전')
  for (const [term, word] of [
    ['ㅈㄱ', '징검다리'],
    ['ㅎㅅ', '허수아비'],
  ]) {
    await page.getByLabel('낱말 찾기').fill(term)
    await expect(page.locator('.list button').filter({ hasText: word })).toBeVisible()
    await expect(page.locator('.list button').filter({ hasText: '왕관' })).toHaveCount(0)
  }
})
test('학생이 없는 무제한 수업과 도입 기준 시각', async ({ page }) => {
  expect([0, 5100, 10000, 20000, 22000].map((ms) => introSlide(21000, ms))).toEqual([0, 1, 2, 3, 3])
  await page.goto('/')
  await click(page, '선생님 입장')
  await page.getByLabel('수업 시간').selectOption('0')
  await click(page, '방 만들기')
  await expect(button(page, '이동')).toHaveCount(10)
  await expect(page.locator('.regions button:enabled')).toHaveCount(0)
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  await expect(button(page, '일시정지')).toBeVisible()
  await expect(button(page, '5분 연장')).toHaveCount(0)
  await click(page, '일시정지')
  await expect(button(page, '계속하기')).toBeVisible()
  await expect(button(page, '5분 연장')).toHaveCount(0)
})
test('학생 순서 변경과 새 입장 후 모둠 유지, 접속 값 없는 학생 초기화', async ({ page }) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await page.getByLabel('모둠 수').selectOption('3')
  await click(page, '방 만들기')
  await expect(button(page, '탐험 시작')).toBeVisible()
  async function roster(reverse: boolean) {
    await page.evaluate((reverse) => {
      const key = 'room' + localStorage.lastRoom
      const room = JSON.parse(localStorage[key])
      const a = { name: '단풍', step: 3, pet: 1, found: { 5: true }, vote: 0 }
      const b = { name: '마루', step: 5, pet: 2, online: true }
      room.players = reverse ? { b, a } : { a, b }
      room.timed = true
      localStorage.setItem(key, JSON.stringify(room))
      window.dispatchEvent(new StorageEvent('storage', { key }))
    }, reverse)
  }
  await roster(false)
  const team = page.locator('tr').filter({ hasText: '단풍' }).locator('select')
  const original = await team.inputValue()
  await roster(true)
  await expect(page.locator('tr').first()).toContainText('마루')
  await expect(team).toHaveValue(original)
  await click(page, '탐험 시작')
  await click(page, '수업 정리')
  await click(page, '다시 시작')
  await page.evaluate(() => {
    const key = 'room' + localStorage.lastRoom
    const room = JSON.parse(localStorage[key])
    room.players.late = { name: '봄', pet: 2, step: 0 }
    localStorage.setItem(key, JSON.stringify(room))
  })
  await click(page, '확인')
  await expect(page.locator('tr')).toHaveCount(3)
  const result = await page.evaluate(() => JSON.parse(localStorage['room' + localStorage.lastRoom]))
  expect(result.players.a).toEqual({ name: '단풍', step: 0, pet: 1 })
  expect(result.players.b.online).toBe(true)
  expect(result.timed).toBe(false)
})
test('징검다리 건넌 뒤 저장 공간 부족 시 팝업에서 다시 저장', async ({ page }) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem
    let fail = true
    Storage.prototype.setItem = function (key, value) {
      if (key === 'solo' && JSON.parse(value).step === 1 && fail) {
        fail = false
        throw new DOMException('full', 'QuotaExceededError')
      }
      write.call(this, key, value)
    }
  })
  await page.goto('/')
  await click(page, '혼자 연습하기')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '숲으로 출발')
  await page.keyboard.press('2')
  await click(page, '다음 편지')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('저장하지 못했어요')
  expect(await page.evaluate(() => JSON.parse(localStorage.solo).step)).toBe(0)
  await click(page, '다음 편지')
  await expect(button(page, missions[1][0])).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.solo).step)).toBe(1)
})
test('손상된 시연 방은 덮어쓰지 않고 오류 표시', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.lastRoom = '123456'
    localStorage.room123456 = '{'
  })
  await click(page, '선생님 입장')
  await click(page, '최근 방 열기')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.room123456)).toBe('{')
})
test('대기실 화살표 이동 복원, 도입 중 재입장, 내보내기 안내', async ({ page, context }) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await click(page, '방 만들기')
  const child = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await child
  await student.getByLabel('번호 또는 별명').fill('하늘')
  await click(student, '입장하기')
  const x = () =>
    student.evaluate(
      () =>
        JSON.parse(localStorage['room' + localStorage.lastRoom]).players[sessionStorage.demoId].x,
    )
  for (const expected of [216, 232]) {
    if (expected === 232) {
      await student.reload()
      await click(student, '입장하기')
    }
    await expect(student.getByText(/선생님을 기다려요/)).toBeVisible()
    await student.keyboard.press('ArrowRight')
    await expect.poll(x).toBe(expected)
  }
  await click(page, '탐험 시작')
  await page.evaluate(() => {
    const key = 'room' + localStorage.lastRoom
    const room = JSON.parse(localStorage[key])
    room.start = Date.now() + 5500
    localStorage.setItem(key, JSON.stringify(room))
  })
  await student.reload()
  await click(student, '입장하기')
  await expect(student.getByRole('dialog')).toContainText('낯선 낱말은')
  await click(page, '내보내기')
  await click(page, '확인')
  await expect(student.getByRole('dialog')).toContainText('방이 종료되었거나 탐험대에서 나왔어요.')
})
