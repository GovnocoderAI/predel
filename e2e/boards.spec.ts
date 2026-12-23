import { expect, test, type Page } from '@playwright/test'

async function canvasBox(page: Page) {
  const box = await page.locator('.board-canvas').boundingBox()
  if (!box) throw new Error('Canvas не найден')
  return box
}

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 6 })
  await page.mouse.up()
}

function elementCounter(page: Page) {
  return page.locator('.board-page > .sr-only[aria-live="polite"]')
}

test.describe('доски', () => {
  test('рисование, инструменты, отмена, экспорт и сохранение после перезагрузки', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Рисование мышью проверяется на десктопе')
    await page.goto('./#/boards')
    await expect(page.getByRole('heading', { level: 1, name: 'Доски' })).toBeVisible()
    await page.getByRole('button', { name: 'Новая доска' }).click()
    await expect(page).toHaveURL(/#\/boards\/board-/)
    await expect(page.getByLabel('Название доски', { exact: true })).toHaveValue('Новая доска')
    await expect(page.locator('.board-save')).toHaveText('Сохранено')
    await expect(elementCounter(page)).toContainText('элементов: 0')

    const box = await canvasBox(page)
    const p = (rx: number, ry: number) => ({ x: box.x + box.width * rx, y: box.y + box.height * ry })

    await drag(page, p(0.22, 0.28), p(0.42, 0.4))
    await expect(elementCounter(page)).toContainText('элементов: 1')

    await page.getByRole('button', { name: 'Линейка', exact: true }).click()
    await drag(page, p(0.25, 0.55), p(0.5, 0.55))
    await expect(elementCounter(page)).toContainText('элементов: 2')

    await page.getByRole('button', { name: 'Прямоугольник', exact: true }).click()
    await drag(page, p(0.55, 0.25), p(0.72, 0.4))
    await page.getByRole('button', { name: 'Эллипс', exact: true }).click()
    await drag(page, p(0.55, 0.5), p(0.7, 0.65))
    await page.getByRole('button', { name: 'Стрелка', exact: true }).click()
    await drag(page, p(0.4, 0.72), p(0.6, 0.82))
    await page.getByRole('button', { name: 'Текст', exact: true }).click()
    await page.mouse.click(p(0.24, 0.7).x, p(0.24, 0.7).y)
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByLabel('Текст надписи').fill('Сила и ускорение')
    await page.getByRole('button', { name: 'Добавить' }).click()
    await page.getByRole('button', { name: 'Формула', exact: true }).click()
    await page.mouse.click(p(0.24, 0.8).x, p(0.24, 0.8).y)
    await page.getByLabel('Текст надписи').fill('F = m · a')
    await page.getByRole('button', { name: 'Добавить' }).click()
    await page.getByRole('button', { name: 'Оси', exact: true }).click()
    await page.mouse.click(p(0.82, 0.7).x, p(0.82, 0.7).y)
    await expect(elementCounter(page)).toContainText('элементов: 8')

    await page.getByRole('button', { name: 'Отменить действие' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 7')
    await page.getByRole('button', { name: 'Повторить действие' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 8')

    await page.getByRole('button', { name: 'Очистить доску' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 0')
    await page.getByRole('button', { name: 'Отменить действие' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 8')

    await page.getByLabel('Название доски', { exact: true }).fill('Динамика: силы')
    await page.getByLabel('Толщина линии').fill('7')
    await page.getByRole('button', { name: 'Скрыть сетку' }).click()
    await expect(page.getByRole('button', { name: 'Показать сетку' })).toBeVisible()

    const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Скачать PNG' }).click()])
    expect(png.suggestedFilename()).toBe('Динамика силы.png')
    const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Сохранить JSON' }).click()])
    expect(json.suggestedFilename()).toBe('Динамика силы.json')
    const jsonPath = await json.path()
    expect(jsonPath).toBeTruthy()

    await page.getByRole('button', { name: 'Очистить доску' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 0')
    await page.getByLabel('Файл доски JSON').setInputFiles(jsonPath!)
    await expect(elementCounter(page)).toContainText('элементов: 8')
    await expect(page.getByLabel('Название доски', { exact: true })).toHaveValue('Динамика: силы')

    await page.waitForTimeout(800)
    await expect(page.locator('.board-save')).toHaveText('Сохранено')
    await page.reload()
    await expect(page.getByLabel('Название доски', { exact: true })).toHaveValue('Динамика: силы')
    await expect(elementCounter(page)).toContainText('элементов: 8')

    await page.goto('./#/boards')
    const card = page.locator('.board-card').filter({ hasText: 'Динамика: силы' })
    await expect(card).toBeVisible()
    await expect(card.getByText('8 элем.')).toBeVisible()
  })

  test('доска открывается из задачи и сохраняет привязку', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Сценарий проверяется на десктопе')
    await page.goto('./#/math/task/math-01-01')
    await expect(page.getByRole('heading', { level: 1, name: 'Вписанная окружность и периметр четырёхугольника' })).toBeVisible()
    await page.getByRole('link', { name: 'Открыть доску' }).click()
    await expect(page).toHaveURL(/#\/boards\/task-math-01-01$/)
    await expect(page.getByLabel('Название доски', { exact: true })).toHaveValue('Доска · Вписанная окружность и периметр четырёхугольника')
    await expect(page.getByRole('heading', { name: 'Вписанная окружность и периметр четырёхугольника', exact: true })).toBeVisible()
    const box = await canvasBox(page)
    await drag(page, { x: box.x + box.width * 0.3, y: box.y + box.height * 0.3 }, { x: box.x + box.width * 0.45, y: box.y + box.height * 0.42 })
    await expect(elementCounter(page)).toContainText('элементов: 1')
    await page.waitForTimeout(800)
    await page.reload()
    await expect(elementCounter(page)).toContainText('элементов: 1')
    await page.goto('./#/boards')
    const card = page.locator('.board-card').filter({ hasText: 'Вписанная окружность' })
    await expect(card).toBeVisible()
    await expect(card.getByText('Доска к задаче')).toBeVisible()
    await expect(card.getByRole('link', { name: 'К задаче' })).toHaveAttribute('href', '#/math/task/math-01-01')
  })

  test('ластик удаляет элемент, а текст можно отменить', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Сценарий проверяется на десктопе')
    await page.goto('./#/boards')
    await page.getByRole('button', { name: 'Новая доска' }).click()
    const box = await canvasBox(page)
    const p = (rx: number, ry: number) => ({ x: box.x + box.width * rx, y: box.y + box.height * ry })
    await page.getByRole('button', { name: 'Прямоугольник', exact: true }).click()
    await drag(page, p(0.3, 0.3), p(0.6, 0.6))
    await expect(elementCounter(page)).toContainText('элементов: 1')
    await page.getByRole('button', { name: 'Ластик', exact: true }).click()
    await drag(page, p(0.31, 0.3), p(0.6, 0.6))
    await expect(elementCounter(page)).toContainText('элементов: 0')
    await page.getByRole('button', { name: 'Отменить действие' }).click()
    await expect(elementCounter(page)).toContainText('элементов: 1')
  })
})
