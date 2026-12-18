import { test, expect, type Page } from '@playwright/test'
import { allLevels, chapters, rows } from '../data'
import { makePlan, route, locate, validPlan } from '../journey'
import {
  buildBlocks,
  buildCatch,
  buildMemory,
  buildShelf,
  buildSort,
  miniGameKind,
} from '../minigames'
import type { Player } from '../types'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = (p: Page, name: string) => button(p, name).click()
const saved = (p: Page) => p.evaluate(() => JSON.parse(localStorage.solo) as Player)

async function capture(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}

test('미니게임 풀 모험(65단계) 및 5종 퍼즐 생성기 무결성', () => {
  const full = makePlan(allLevels, 'full', [], true, 3, 3, 12345, 3)
  expect(validPlan(full)).toBe(true)
  expect(full.order).toHaveLength(21)
  expect(full.total).toBe(65)

  const arcade = makePlan(chapters[0], 'minigame', [], false, 3, 3, 12345, 3)
  expect(validPlan(arcade)).toBe(true)
  expect(arcade.order).toEqual([15, 16, 17, 18, 19])
  expect(arcade.total).toBe(15)

  const usedWords = new Set<number>()
  for (let id = 15; id <= 24; id++) {
    for (let r = 0; r < 6; r++) {
      const k = miniGameKind(id)
      if (k === 'memory') {
        const p = buildMemory(id, r, 42, 'u1')
        expect(p.cards).toHaveLength(p.pairs * 2)
        p.cards.forEach((c) => usedWords.add(c.pairId))
      } else if (k === 'blocks') {
        const p = buildBlocks(id, r, 42, 'u1')
        expect(p.letters.join('')).toBe(p.word)
        expect(p.pool.length).toBeGreaterThanOrEqual(p.letters.length + 3)
        usedWords.add(p.wordId)
      } else if (k === 'catch') {
        const p = buildCatch(id, r, 42, 'u1')
        expect(p.options).toHaveLength(3)
        expect(p.options.filter((o) => o.isTarget)).toHaveLength(1)
        p.options.forEach((o) => usedWords.add(o.wordId))
      } else if (k === 'sort') {
        const p = buildSort(id, r, 42, 'u1')
        expect(p.items).toHaveLength(4)
        p.items.forEach((it) => usedWords.add(it.wordId))
      } else {
        const p = buildShelf(id, r, 42, 'u1')
        expect(p.books).toHaveLength(4)
        for (let i = 1; i < p.sortedIds.length; i++) {
          expect(
            rows[p.sortedIds[i - 1]][0].localeCompare(rows[p.sortedIds[i]][0], 'ko'),
          ).toBeLessThan(0)
        }
        p.books.forEach((b) => usedWords.add(b.wordId))
      }
    }
  }
  // Verify previously unused dictionary words (15..49) are richly utilized
  const extraDictUsed = Array.from(usedWords).filter((idx) => idx >= 15 && idx <= 49)
  expect(extraDictUsed.length).toBeGreaterThanOrEqual(25)
})

test('미니게임 아케이드 5종 전체 완주 (메모리·글자조립·낚시·분류·가나다 책꽂이)', async ({
  page,
}) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))

  await page.goto('/')
  await click(page, '혼자 연습하기')
  await click(page, '미니게임 아케이드 · 15개')
  await click(page, '새 탐험')
  for (let i = 0; i < 3; i++) await click(page, '다음')
  await click(page, '숲으로 출발')

  const solo = await saved(page)
  const plan = solo.plan!
  const course = route({ levels: chapters[0], plan })
  expect(course.total).toBe(15)

  for (let step = 0; step < 15; step++) {
    const { id, round } = locate(course, step)
    const k = miniGameKind(id)
    await expect(page.locator(`.mg-${k}`)).toBeVisible()
    if (round === 0) await capture(page, 'mg-' + k)

    if (k === 'memory') {
      const p = buildMemory(id, round, plan.seed, '탐험가')
      const byPair = new Map<number, number[]>()
      p.cards.forEach((c, idx) => {
        const arr = byPair.get(c.pairId) ?? []
        arr.push(idx)
        byPair.set(c.pairId, arr)
      })
      const cards = page.locator('.mem-card')
      for (const pair of byPair.values()) {
        await cards.nth(pair[0]).click()
        await cards.nth(pair[1]).click()
      }
    } else if (k === 'blocks') {
      const p = buildBlocks(id, round, plan.seed, '탐험가')
      const tiles = page.locator('.blocks-pool .tile')
      if (round === 0) {
        const wrongIdx = p.pool.findIndex((t) => t.ch !== p.letters[0])
        await tiles.nth(wrongIdx).click()
        await tiles.nth(wrongIdx).click()
        await expect(page.locator('.hint-pill')).toContainText(p.initials)
      }
      const clicked = new Set<number>()
      for (const ch of p.letters) {
        const idx = p.pool.findIndex((t, i) => t.ch === ch && !clicked.has(i))
        clicked.add(idx)
        await tiles.nth(idx).click()
      }
    } else if (k === 'catch') {
      const p = buildCatch(id, round, plan.seed, '탐험가')
      const targetIdx = p.options.findIndex((o) => o.isTarget)
      if (round === 0) {
        const wrongIdx = p.options.findIndex((o) => !o.isTarget)
        await page.locator('.catch-controls button').nth(wrongIdx + 1).click()
        await expect(page.locator('.mg-bar [role=status]')).toContainText('다시 노려 봐')
      }
      await page.locator('.catch-controls button').nth(targetIdx + 1).click()
    } else if (k === 'sort') {
      const p = buildSort(id, round, plan.seed, '탐험가')
      for (let i = 0; i < p.items.length; i++) {
        const side = p.items[i].side
        if (round === 0 && i === 0) {
          await page.locator(side === 0 ? '.sort-bin.right' : '.sort-bin.left').click()
          await expect(page.locator('.mg-bar [role=status]')).toContainText('다시 살펴봐')
        }
        await page.locator(side === 0 ? '.sort-bin.left' : '.sort-bin.right').click()
      }
    } else {
      const p = buildShelf(id, round, plan.seed, '탐험가')
      const books = page.locator('.book-pile .shelf-book')
      if (round === 0) {
        const wrongIdx = p.books.findIndex((b) => b.wordId !== p.sortedIds[0])
        await books.nth(wrongIdx).click()
        await expect(page.locator('.mg-bar [role=status]')).toContainText('먼저 오는')
      }
      for (const wordId of p.sortedIds) {
        const idx = p.books.findIndex((b) => b.wordId === wordId)
        await books.nth(idx).click()
      }
    }
    await expect.poll(async () => (await saved(page)).step).toBe(step + 1)
  }

  await expect(page.getByText(/모험을 마친 대원/)).toBeVisible()
  expect(errors).toEqual([])
})

test('교사 미니게임 풀 모험(65단계) 생성 및 미니게임 아케이드 교실 제어', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await page.getByLabel('게임 구성').selectOption('full')
  await expect(page.getByText(/21구간 · 총 65단계/)).toBeVisible()
  await page.getByLabel('게임 구성').selectOption('minigame')
  await expect(page.getByText(/5구간 · 총 15단계 · 완주 후 반복 가능/)).toBeVisible()
  await click(page, '방 만들기')

  const child = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await child
  await student.getByLabel('번호 또는 별명').fill('솔방울')
  await click(student, '입장하기')
  await expect(page.locator('table')).toContainText('솔방울')
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  await expect(student.locator('.mg-memory')).toBeVisible()
  await click(page, '이벤트 건너뛰기')
  await click(page, '확인')
  await expect(student.locator('.mg-blocks')).toBeVisible()
  await click(page, '한 판 더')
  await click(page, '확인')
  await expect(student.locator('.mg-memory')).toBeVisible()
})

test('일시정지·계속하기 후에도 학생 미션 성공 창 유지 및 차단 해제 후 재입장', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await click(page, '선생님 입장')
  await click(page, '방 만들기')
  const child = context.waitForEvent('page')
  await page.getByText('참여 화면').click()
  const student = await child
  await student.getByLabel('번호 또는 별명').fill('여울')
  await click(student, '입장하기')
  await expect(page.locator('table')).toContainText('여울')
  await click(page, '탐험 시작')
  await click(page, '도입 건너뛰기')
  await expect(button(student, '징검다리')).toBeVisible()
  // Solve mission 0 so "미션 성공!" dialog opens
  await student.keyboard.press('2')
  await expect(student.getByRole('dialog')).toContainText('미션 성공!')
  // Teacher pauses and resumes — popup must survive!
  await click(page, '일시정지')
  await expect(student.getByRole('dialog')).toContainText('멈추고')
  await click(page, '계속하기')
  await expect(student.getByRole('dialog')).toContainText('미션 성공!')
  await click(student, '다음 편지')
  await expect(button(student, '그루터기')).toBeVisible()

  // Kick student, then unblock and verify student can rejoin
  await click(page, '내보내기')
  await click(page, '확인')
  await expect(student.getByRole('dialog')).toContainText('방이 종료되었거나 탐험대에서 나왔어요.')
  await click(page, '내보낸 대원 1명 · 차단 해제')
  await click(page, '확인')
  await student.reload()
  await student.getByLabel('번호 또는 별명').fill('여울')
  await click(student, '입장하기')
  await expect(button(student, '징검다리')).toBeVisible()
})

test('낚시 미니게임 roundRect 미지원(구형 Safari) 폴백 및 버튼 Enter 접근성', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    ;(CanvasRenderingContext2D.prototype as unknown as Record<string, unknown>).roundRect = undefined
  })
  const plan = makePlan(chapters[0], 'minigame', [], false, 3, 3, 777, 3)
  await page.goto('/')
  await page.evaluate(
    (plan) =>
      localStorage.setItem(
        'solo',
        JSON.stringify({ name: '탐험가', pet: 0, step: 6, found: {}, intro: false, plan }),
      ),
    plan,
  )
  await page.reload()
  await click(page, '혼자 연습하기')
  await click(page, '이어하기')
  await expect(page.locator('.mg-catch')).toBeVisible()
  // Focus "작은 사전" button and press Enter — must open dictionary instead of catching
  const dictBtn = page.getByRole('button', { name: '작은 사전' })
  await dictBtn.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('낱말 찾기')).toBeVisible()
  expect(errors).toEqual([])
})
