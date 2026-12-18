import { test, expect, type Page } from '@playwright/test'
import { challenge, makePlan, route, locate, parcels, progress, validPlan } from '../journey'
import { missions, chapters } from '../data'
import type { Player, GameRoom } from '../types'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = (p: Page, name: string) => button(p, name).click()
const saved = (p: Page) => p.evaluate(() => JSON.parse(localStorage.solo) as Player)
const room: GameRoom = { levels: chapters[0], status: 'run', plan: makePlan(chapters[0]) }
const course = route(room)
async function open(page: Page, step?: number) {
  await page.goto('/')
  if (step !== undefined) {
    await page.evaluate(
      ({ plan, step }) =>
        localStorage.setItem('solo', JSON.stringify({ plan, step, pet: 1, name: '별' })),
      { plan: room.plan, step },
    )
    await page.reload()
  }
  await click(page, '혼자 연습하기')
  if (step !== undefined) {
    await click(page, '이어하기')
    return
  }
  await click(page, '새 탐험')
  for (let j = 0; j < 3; j++) await click(page, '다음')
  await click(page, '숲으로 출발')
}
async function skip(page: Page) {
  const intro = page.locator('.arrival')
  for (let j = 0; j < 2; j++) if (await intro.isVisible()) await intro.click({ timeout: 2000 })
}
async function resume(page: Page) {
  await page.reload()
  await click(page, '혼자 연습하기')
  await click(page, '이어하기')
}
async function capture(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
test('종합 모험 32단계 · 사전, 오답, 펫, 두 배달과 다섯 보호막', async ({ page }) => {
  test.setTimeout(188000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await open(page)
  const plan = (await saved(page)).plan
  expect(plan?.order).toEqual([0, 10, 1, 11, 2, 12, 3, 13, 4, 14])
  for (let step = 0; step < 32; step++) {
    const { id, round, size } = locate(course, step)
    if (id < 10) {
      const row = missions[3 * id + round]
      await expect(button(page, row[0])).toBeVisible()
      await page.keyboard.press(String(+row[5] + 1))
      await click(page, round === 2 ? '조각 모으기' : '다음 편지')
    } else {
      await expect(page.locator('.encounter')).toBeVisible()
      await skip(page)
      const q = challenge({ ...room, plan }, id, round, '탐험가')
      if ([4, 10, 29].includes(step)) {
        const before = await page.locator('.commands').innerText()
        await resume(page)
        await expect(page.locator('.commands')).toHaveText(/.+/)
        expect(await page.locator('.commands').innerText()).toBe(before)
      }
      if (!round) await capture(page, 'event-' + id)
      if (id === 11 || id === 13 || q.type === 4) {
        const target = page.locator('button.target')
        const index =
          id === 14 ? q.cards.indexOf(q.target) : parcels[(id === 11 ? 0 : 6) + round][3]
        if (step === 9) {
          await page.locator('.package').click()
          await target.nth(6).click()
          await expect(page.locator('.riddle')).toContainText('산마루')
          expect((await saved(page)).step).toBe(9)
        }
        if (round % 2 === 0) await page.locator('.package').dragTo(target.nth(index))
        else {
          await page.locator('.package').click()
          await target.nth(index).click()
        }
      } else {
        const cards = page.locator('.spell')
        if (step === 3) {
          await click(page, '작은 사전')
          await expect(page.getByLabel('낱말 찾기')).toBeVisible()
          await click(page, '닫기')
          for (let i = 0; i < 3; i++) {
            await cards.nth(q.cards.findIndex((n) => n !== q.target)).click()
            await expect(cards.first()).toBeEnabled()
            if (i === 1) await expect(page.locator('.flash')).toBeVisible()
          }
          await expect(page.locator('.riddle')).toContainText(q.meaning)
          expect((await saved(page)).step).toBe(3)
        }
        await cards.nth(q.cards.indexOf(q.target)).click()
        await expect(cards.first()).toBeDisabled()
      }
      if (round === size - 1) {
        await expect(page.getByRole('dialog', { name: '모험 보상' })).toBeVisible()
        await capture(page, 'prize-' + id)
        for (let j = 0; j < (id === 14 ? 4 : 1); j++) await click(page, '다음')
        await click(page, '계속 탐험')
        if (id === 10) {
          await click(page, '펫 도감')
          const buddy = page.locator('.collection section button').first()
          await buddy.click()
          await expect(buddy).toHaveAttribute('aria-pressed', 'false')
          await buddy.click()
          await expect(buddy).toHaveAttribute('aria-pressed', 'true')
          await click(page, '닫기')
        }
      }
    }
    await expect.poll(async () => (await saved(page)).step).toBe(step + 1)
  }
  await expect(page.getByText(/황금사전의 수호자/)).toBeVisible()
  expect((await saved(page)).rewards).toMatchObject({
    pet0: true,
    pet1: true,
    pet2: true,
    gear0: true,
    gear1: true,
    gear2: true,
    gear3: true,
  })
  expect(errors).toEqual([])
})
test('선택한 지역의 문제 은행, 제외한 이벤트와 반복 구성', () => {
  for (let area = 0; area < 10; area++) {
    const plan = makePlan([area], 'custom', [], true)
    const current = { ...room, levels: [area], plan }
    expect(route(current).total).toBe(8)
    for (let i = 0; i < 5; i++) {
      const q = challenge(current, 14, i, '별')
      expect(q.cards.every((n) => Math.floor(n / 3) === area)).toBe(true)
      expect(q.cards).toContain(q.target)
      if (i === 2) expect(q.prompt).toContain('▰')
    }
  }
  expect(makePlan([0, 1], 'battle').order).toEqual([10, 12])
  expect(makePlan([0], 'delivery').order).toEqual([11, 13])
  expect(validPlan({ ...room.plan!, order: [10, 10] })).toBe(false)
  const p = { name: '별', step: 5, pet: 0, rewards: { event10: true } }
  expect(progress(p, course).prize).toBeUndefined()
})
test('교사 맞춤 구성, 이동, 일시정지 중 전투 차단, 건너뛰기 및 완료율', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await page.getByLabel('게임 구성').selectOption('custom')
  await page.getByLabel('전투 문제 수').selectOption('1')
  await page.getByLabel('배달 미션 수').selectOption('2')
  await page.getByLabel('최종 보스전').uncheck()
  await click(page, '방 만들기')
  const tab = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await tab
  await student.getByLabel('번호 또는 별명').fill('바람')
  await click(student, '입장하기')
  await expect(page.locator('table')).toContainText('바람')
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  const move = async (index: number) => {
    await page.locator('.regions section').nth(index).getByRole('button').click()
    await click(page, '확인')
  }
  await move(1)
  await expect(student.locator('.e10')).toBeVisible()
  await click(page, '일시정지')
  await expect(student.getByRole('dialog')).toContainText('멈추고')
  await click(page, '계속하기')
  await click(page, '이벤트 건너뛰기')
  await click(page, '확인')
  await expect(button(student, '산기슭')).toBeVisible()
  await move(7)
  await expect(student.locator('.e13')).toBeVisible()
  await click(page, '이벤트 건너뛰기')
  await click(page, '확인')
  await expect(button(student, '횃불')).toBeVisible()
  for (let i = 12; i < 15; i++) {
    await student.keyboard.press(String(+missions[i][5] + 1))
    await click(student, i === 14 ? '조각 모으기' : '다음 편지')
  }
  await expect(page.locator('.bar')).toContainText('100%')
  await expect(page.locator('table')).toContainText('탐험 3')
})
test('기존 방은 탐험만 진행', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    sessionStorage.demoId = 'teacher'
    localStorage.lastRoom = '123456'
    localStorage.room123456 = JSON.stringify({
      owner: 'teacher',
      title: '기존 수업',
      status: 'run',
      locked: false,
      levels: [0, 1, 2, 3, 4],
      groups: 0,
      players: { s: { name: '기존', pet: 0, step: 3 } },
    })
  })
  await click(page, '선생님 입장')
  await click(page, '최근 방 열기')
  await expect(button(page, '이동')).toHaveCount(5)
  await expect(page.locator('.regions section').nth(1)).toContainText('기존')
  await expect(button(page, '이벤트 건너뛰기')).toHaveCount(0)
})
test.describe('태블릿', () => {
  test.use({ hasTouch: true, viewport: { width: 768, height: 1024 } })
  test('손가락으로 배달하고 가로 전환', async ({ page }) => {
    await open(page, 10)
    await page.locator('.package').tap()
    await page.locator('.target').nth(4).tap()
    await expect.poll(async () => (await saved(page)).step).toBe(11)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.locator('.package').tap()
    await page.locator('.target').nth(8).tap()
    await expect(page.locator('.prize')).toBeVisible()
    for (const size of [
      [768, 1024],
      [1280, 800],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width: size[0], height: size[1] })
      await expect(button(page, '다음')).toBeInViewport()
    }
  })
})
