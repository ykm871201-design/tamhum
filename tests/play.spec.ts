import { test, expect, type Page } from '@playwright/test'
import { rows } from '../data'
import { toggleRun, clock, validRoom } from '../logic'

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
test('도감, 사전, 15개 미션, 이어하기', async ({ page }) => {
  let errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await capture(page, 'home')
  await click(page, '혼자 연습하기')
  await capture(page, 'pets')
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
  for (let i = 0; i < 15; i++) {
    await expect(button(page, rows[i][0])).toBeVisible()
    if (i % 3 === 0 && i) await capture(page, 'area' + i)
    if (!i) {
      const box = await page.locator('.field').boundingBox()
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.52)
    } else await page.keyboard.press(String(+rows[i][5] + 1))
    await click(page, i % 3 === 2 ? '조각 모으기' : '다음 편지')
    if (i === 5) {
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
  page.once('dialog', (d) => d.accept())
  await click(page, '방 삭제')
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
  const room = { owner: 'teacher', title: '교실', groups: 0, levels: [2], status: 'run' }
  expect(validRoom(room)).toBe(true)
  expect(validRoom({ ...room, levels: [] })).toBe(false)
  expect(validRoom({ ...room, players: { student: { name: '단풍', pet: 1, step: 0.5 } } })).toBe(
    false,
  )
  expect(validRoom({ ...room, levels: [5] })).toBe(false)
})
