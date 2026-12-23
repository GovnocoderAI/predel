import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const widths = [320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560]

async function expectNoSeriousAxe(page: Page) {
  await page.waitForTimeout(200)
  const result = await new AxeBuilder({ page }).analyze()
  const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
  expect(serious).toEqual([])
}

test.describe('качество конструктора сечений', () => {
  test('доступность страницы и пресета', async ({ page }) => {
    await page.goto('./#/sections')
    await expect(page.getByRole('heading', { level: 1, name: 'Сечения многогранников' })).toBeVisible()
    await expectNoSeriousAxe(page)
    await page.goto('./#/sections?task=math-14-01')
    await expect(page.getByRole('heading', { name: 'Площадь диагонального сечения пирамиды' })).toBeVisible()
    await expectNoSeriousAxe(page)
  })

  test('нет переполнения на всех ширинах, включая движок', async ({ page }) => {
    await page.goto('./#/sections?task=math-14-01')
    await expect(page.locator('.sections-frame')).toBeVisible()
    const frame = page.frames().find((item) => item.url().includes('/sections/engine.html'))
    expect(frame).toBeTruthy()
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.waitForTimeout(120)
      const outer = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(outer, `outer overflow at ${width}`).toBeLessThanOrEqual(1)
      const inner = await frame!.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        canvas: Boolean(document.querySelector('canvas#cv')),
      }))
      expect(inner.canvas).toBe(true)
      expect(inner.overflow, `iframe overflow at ${width}`).toBeLessThanOrEqual(1)
    }
  })
})
