import { expect, test } from '@playwright/test'

const themes = ['light', 'dark', 'blue'] as const

test.describe('визуальные снимки', () => {
  for (const theme of themes) {
    test(`главная в теме ${theme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript((value) => {
        window.localStorage.setItem('predel-settings', JSON.stringify({ state: { theme: value, lastSubject: 'math' }, version: 1 }))
      }, theme)
      await page.goto('./')
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Подготовка к ЕГЭ')
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await expect(page.getByRole('heading', { name: 'Собери пробный вариант и найди слабые темы' })).toBeVisible()
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect(page.locator('.site-footer')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveScreenshot(`home-${theme}.png`, {
        fullPage: true,
        animations: 'disabled',
        maxDiffPixelRatio: 0.02,
      })
    })
  }

  const pages = [
    { name: 'subject-math', route: '/#/math', ready: 'Задания по номерам' },
    { name: 'bank-math', route: '/#/math/tasks', ready: 'Найдено' },
    { name: 'task-math', route: '/#/math/task/math-01-01', ready: 'Условие' },
    { name: 'task-detailed', route: '/#/math/task/math-13-01', ready: 'Развёрнутое решение' },
    { name: 'builder-math', route: '/#/math/builder', ready: 'Предпросмотр варианта' },
    { name: 'trainer-math', route: '/#/math/trainer', ready: 'Проверь себя в формате настоящего ЕГЭ' },
    { name: 'boards-list', route: '/#/boards', ready: 'Досок пока нет' },
    { name: 'methods-math', route: '/#/math/methods', ready: 'Методы решения' },
    { name: 'method-algebra', route: '/#/math/methods/math-algebra', ready: 'Теория и идея' },
    { name: 'progress-empty', route: '/#/progress', ready: 'Статистика появится после первых решений' },
    { name: 'settings', route: '/#/settings', ready: 'Настройки и данные' },
  ]

  test('редактор доски', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./#/boards')
    await page.getByRole('button', { name: 'Новая доска' }).click()
    await expect(page.locator('.board-canvas')).toBeVisible()
    await expect(page.locator('.board-save')).toHaveText('Сохранено')
    await page.evaluate(() => document.fonts.ready)
    await expect(page).toHaveScreenshot('board-editor.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
    })
  })

  for (const item of pages) {
    test(`страница ${item.name}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`./${item.route}`)
      await expect(page.getByText(item.ready).first()).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveScreenshot(`${item.name}.png`, {
        fullPage: true,
        animations: 'disabled',
        maxDiffPixelRatio: 0.02,
      })
    })
  }
})
