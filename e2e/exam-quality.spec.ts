import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const widths = [320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560]

async function expectNoOverflowAtWidths(page: Page, widthsToCheck: number[]) {
  for (const width of widthsToCheck) {
    await page.setViewportSize({ width, height: 900 })
    const result = await page.evaluate(() => {
      const viewport = window.innerWidth
      const scrollOverflow = document.documentElement.scrollWidth - viewport
      const clippedByAncestor = (element: HTMLElement) => {
        let parent = element.parentElement
        while (parent && parent !== document.body) {
          const style = getComputedStyle(parent)
          if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) return true
          parent = parent.parentElement
        }
        return false
      }
      const offenders: string[] = []
      for (const node of Array.from(document.querySelectorAll('main *'))) {
        const element = node as HTMLElement
        if (element.closest('[aria-hidden="true"]')) continue
        const style = getComputedStyle(element)
        if (style.position === 'fixed') continue
        const rect = element.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        if (rect.right > viewport + 2 || rect.left < -2) {
          if (clippedByAncestor(element)) continue
          offenders.push(`${element.tagName}.${String(element.className)}:${Math.round(rect.left)}..${Math.round(rect.right)}`)
          if (offenders.length >= 5) break
        }
      }
      return { scrollOverflow, offenders }
    })
    expect(result.scrollOverflow, `scroll width at ${width}`).toBeLessThanOrEqual(1)
    expect(result.offenders, `offenders at ${width}`).toEqual([])
  }
}

async function expectNoSeriousAxe(page: Page) {
  await page.waitForTimeout(200)
  const result = await new AxeBuilder({ page }).analyze()
  const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
  expect(serious).toEqual([])
}

test.describe('качество конструктора и тренажёра', () => {
  test('доступность конструктора и тренера', async ({ page }) => {
    await page.goto('./#/math/builder')
    await expect(page.getByRole('heading', { level: 1, name: 'Конструктор вариантов' })).toBeVisible()
    await expectNoSeriousAxe(page)

    await page.goto('./#/physics/trainer')
    await expect(page.getByRole('heading', { level: 1, name: 'Тренажёр экзамена' })).toBeVisible()
    await expectNoSeriousAxe(page)
  })

  test('доступность экрана экзамена и результата', async ({ page }) => {
    await page.goto('./#/informatics/trainer')
    await page.getByRole('button', { name: 'Начать полный вариант' }).click()
    await expect(page.locator('.exam-timer')).toBeVisible()
    await expectNoSeriousAxe(page)

    await page.getByRole('button', { name: 'Завершить', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expectNoSeriousAxe(page)
    await page.getByRole('button', { name: 'Завершить и проверить' }).click()
    await expect(page.getByText('Попытка завершена')).toBeVisible()
    await expectNoSeriousAxe(page)
  })

  test('нет переполнения на всех ширинах', async ({ page }) => {
    await page.goto('./#/math/builder')
    await expect(page.getByRole('heading', { level: 1, name: 'Конструктор вариантов' })).toBeVisible()
    await expectNoOverflowAtWidths(page, widths)

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('./#/physics/trainer')
    await expect(page.getByRole('heading', { level: 1, name: 'Тренажёр экзамена' })).toBeVisible()
    await expectNoOverflowAtWidths(page, widths)

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('button', { name: 'Начать полный вариант' }).click()
    await expect(page.locator('.exam-timer')).toBeVisible()
    await expectNoOverflowAtWidths(page, widths)

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('button', { name: 'Завершить', exact: true }).click()
    await page.getByRole('button', { name: 'Завершить и проверить' }).click()
    await expect(page.getByText('Попытка завершена')).toBeVisible()
    await expectNoOverflowAtWidths(page, widths)
  })
})
