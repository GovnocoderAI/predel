import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const widths = [320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560]
const routes = [
  { route: '/#/math/methods', ready: 'Методы решения' },
  { route: '/#/math/methods/math-algebra', ready: 'Теория и идея' },
  { route: '/#/progress', ready: 'Прогресс' },
  { route: '/#/settings', ready: 'Настройки и данные' },
]

async function expectNoSeriousAxe(page: Page) {
  await page.waitForTimeout(200)
  const result = await new AxeBuilder({ page }).analyze()
  const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
  expect(serious).toEqual([])
}

async function expectNoOverflow(page: Page, route: string) {
  for (const width of widths) {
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
    expect(result.scrollOverflow, `scroll width at ${width} on ${route}`).toBeLessThanOrEqual(1)
    expect(result.offenders, `offenders at ${width} on ${route}`).toEqual([])
  }
}

test.describe('качество разделов методов, прогресса и настроек', () => {
  for (const item of routes) {
    test(`доступность ${item.route}`, async ({ page }) => {
      await page.goto(`./${item.route}`)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      await expect(page.getByText(item.ready).first()).toBeVisible()
      await expectNoSeriousAxe(page)
    })
  }

  test('нет переполнения на всех ширинах', async ({ page }) => {
    for (const item of routes) {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(`./${item.route}`)
      await expect(page.getByText(item.ready).first()).toBeVisible()
      await expectNoOverflow(page, item.route)
    }
  })
})
