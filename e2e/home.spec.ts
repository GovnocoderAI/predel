import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const widths = [320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560]

test.describe('главная страница', () => {
  test('открывается, показывает три предмета и ведёт в раздел', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Подготовка к ЕГЭ')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.getByRole('heading', { name: 'Всё для подготовки в одном месте' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Математика' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Физика' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Информатика' })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.getByRole('link', { name: /Открыть предмет/ }).first().click()
    await expect(page).toHaveURL(/#\/math$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Математика' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('переключает три темы и сохраняет выбор после перезагрузки', async ({ page }) => {
    await page.goto('./')
    const toggle = page.locator('.theme-toggle')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue')
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('не имеет горизонтального переполнения на всех ширинах', async ({ page }) => {
    await page.goto('./')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.getByRole('heading', { name: 'Собери пробный вариант и найди слабые темы' })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      const overflow = await page.evaluate(() => {
        const viewport = window.innerWidth
        const scrollOverflow = document.documentElement.scrollWidth - viewport
        const offenders: string[] = []
        for (const node of Array.from(document.querySelectorAll('main *'))) {
          const element = node as HTMLElement
          if (element.closest('[aria-hidden="true"]')) continue
          const style = getComputedStyle(element)
          if (style.position === 'fixed') continue
          const rect = element.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) continue
          if (rect.right > viewport + 2 || rect.left < -2) {
            offenders.push(`${element.tagName}.${element.className}:${Math.round(rect.left)}..${Math.round(rect.right)}`)
            if (offenders.length >= 5) break
          }
        }
        return { scrollOverflow, offenders }
      })
      expect(overflow.scrollOverflow, `scroll width at ${width}`).toBeLessThanOrEqual(1)
      expect(overflow.offenders, `offenders at ${width}`).toEqual([])
    }
  })

  test('не имеет критичных нарушений доступности', async ({ page }) => {
    await page.goto('./')
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.getByRole('heading', { name: 'Собери пробный вариант и найди слабые темы' })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 0))
    const result = await new AxeBuilder({ page }).analyze()
    const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
    expect(serious).toEqual([])
  })

  test('показывает 404 для неизвестного адреса', async ({ page }) => {
    await page.goto('./#/unknown-page')
    await expect(page.getByRole('heading', { name: 'Такой страницы нет' })).toBeVisible()
  })
})
