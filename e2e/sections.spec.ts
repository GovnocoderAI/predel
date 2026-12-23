import { expect, test } from '@playwright/test'

test.describe('конструктор сечений', () => {
  test('загружает пресет задачи, строит сечение и отдаёт PNG', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto('./#/sections?task=math-14-01')
    await expect(page.getByRole('heading', { level: 1, name: 'Сечения многогранников' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Площадь диагонального сечения пирамиды' })).toBeVisible()
    const frame = page.frameLocator('.sections-frame')
    await expect(frame.locator('#t-text')).toContainText('Построй сечение правильной четырёхугольной пирамиды', { timeout: 15000 })
    const inner = page.frames().find((item) => item.url().includes('/sections/engine.html'))
    expect(inner).toBeTruthy()
    await expect
      .poll(async () => {
        return inner!.evaluate(() => {
          const state = (window as unknown as { eval: (code: string) => unknown }).eval('({fig:A.figName,sec:A.secPoly.length,plan:A.plan.length,done:A.done,names:A.alpha&&A.alpha.names})')
          return JSON.stringify(state)
        })
      })
      .toContain('"done":true')
    const state = await inner!.evaluate(() =>
      (window as unknown as { eval: (code: string) => unknown }).eval('({fig:A.figName,sec:A.secPoly.length,plan:A.plan.length,done:A.done,names:A.alpha&&A.alpha.names})'),
    )
    expect(state).toMatchObject({ fig: expect.stringContaining('Пирамида'), done: true })
    expect((state as { sec: number }).sec).toBeGreaterThanOrEqual(3)
    expect((state as { names: string[] }).names).toEqual(['A', 'C', 'S'])
    await expect(frame.locator('#q-proof')).toContainText('α')

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Скачать PNG' }).click()])
    expect(download.suggestedFilename()).toBe('sechenie-math-14-01.png')
    await expect(page.locator('.sections-toast')).toContainText('Снимок сечения сохранён')
    expect(errors).toEqual([])
  })

  test('синхронизирует тему с движком и работает без задачи', async ({ page }) => {
    await page.goto('./#/sections')
    await expect(page.getByRole('heading', { level: 1, name: 'Сечения многогранников' })).toBeVisible()
    const inner = page.frames().find((item) => item.url().includes('/sections/engine.html'))
    await expect.poll(() => page.frames().some((item) => item.url().includes('/sections/engine.html'))).toBe(true)
    const frame = page.frames().find((item) => item.url().includes('/sections/engine.html'))!
    await page.locator('.theme-toggle').click()
    await expect.poll(async () => frame.evaluate(() => document.body.classList.contains('dark'))).toBe(true)
    await page.locator('.theme-toggle').click()
    await expect.poll(async () => frame.evaluate(() => document.body.classList.contains('blue'))).toBe(true)
    await page.locator('.theme-toggle').click()
    await expect.poll(async () => frame.evaluate(() => !document.body.classList.contains('dark') && !document.body.classList.contains('blue'))).toBe(true)
    expect(inner).toBeTruthy()
  })

  test('неизвестная задача не ломает движок', async ({ page }) => {
    await page.goto('./#/sections?task=math-99-99')
    await expect(page.getByRole('heading', { level: 1, name: 'Сечения многогранников' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Задача не найдена' })).toBeVisible()
    await expect(page.locator('.sections-frame')).toBeVisible()
  })
})
