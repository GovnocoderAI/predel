import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const widths = [320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560]

async function expectNoOverflow(page: Page, route: string) {
  await page.goto(route)
  await expect(page.locator('main h1').first()).toBeVisible()
  await page.waitForTimeout(250)
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    const result = await page.evaluate(() => {
      const viewport = window.innerWidth
      const scrollOverflow = document.documentElement.scrollWidth - viewport
      const offenders: string[] = []
      const clippedByAncestor = (element: HTMLElement) => {
        let parent = element.parentElement
        while (parent && parent !== document.body) {
          const style = getComputedStyle(parent)
          if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) return true
          parent = parent.parentElement
        }
        return false
      }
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

test.describe('учебные разделы', () => {
  test('дашборд, банк, фильтры и решение задачи с сохранением прогресса', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Длинный сценарий проверяется на десктопе, мобильный покрыт отдельным тестом')
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto('./#/math')
    await expect(page.getByRole('heading', { level: 1, name: 'Математика' })).toBeVisible()
    await expect(page.getByText('0 из 19 задач', { exact: false })).toBeVisible()
    await page.locator('.subject-nav').getByRole('link', { name: 'Банк задач' }).click()
    await expect(page).toHaveURL(/#\/math\/tasks$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Банк задач' })).toBeVisible()
    await expect(page.getByText(/Найдено/)).toContainText('19 из 19')

    await page.getByLabel('Поиск по задачам').fill('иррациональное')
    await expect(page.getByText(/Найдено/)).toContainText('1 из 19')
    await expect(page.getByRole('heading', { name: 'Иррациональное уравнение' })).toBeVisible()
    await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
    await expect(page.getByText(/Найдено/)).toContainText('19 из 19')

    await page.getByRole('button', { name: 'Базовый', exact: true }).click()
    await expect(page.getByText(/Найдено/)).not.toContainText('19 из 19')
    await expect(page.getByRole('heading', { name: 'Логарифмическое уравнение с отбором корней' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
    await expect(page.getByText(/Найдено/)).toContainText('19 из 19')

    await page.getByRole('link', { name: 'Вписанная окружность и периметр четырёхугольника' }).click()
    await expect(page).toHaveURL(/#\/math\/task\/math-01-01$/)
    const answerInput = page.getByRole('textbox', { name: 'Ответ' })
    await answerInput.fill('4')
    await page.getByRole('button', { name: 'Проверить ответ' }).click()
    await expect(page.locator('.answer-feedback')).toContainText('Неверно')
    await page.getByRole('button', { name: 'Показать решение', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Свойство описанного четырёхугольника' })).toBeVisible()
    await answerInput.fill('3')
    await page.getByRole('button', { name: 'Проверить ответ' }).click()
    await expect(page.locator('.answer-feedback')).toContainText('Верно')
    await expect(page.getByText('Задача уже засчитана')).toBeVisible()

    await page.reload()
    await expect(page.locator('.answer-feedback')).toHaveCount(0)
    await expect(page.getByText('Решено', { exact: true })).toBeVisible()
    await page.goto('./#/math')
    await expect(page.getByText('1 из 19 задач', { exact: false })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('развёрнутый ответ оценивается по критериям и сохраняется', async ({ page }) => {
    await page.goto('./#/math/task/math-13-01')
    await expect(page.getByRole('heading', { level: 1, name: 'Логарифмическое уравнение с отбором корней' })).toBeVisible()
    await page.getByRole('button', { name: 'Показать решение и критерии' }).click()
    await expect(page.getByRole('heading', { name: 'Критерии оценивания' })).toBeVisible()
    const criteria = page.locator('.criteria__item')
    await expect(criteria).toHaveCount(2)
    await criteria.nth(0).click()
    await expect(page.locator('.criteria__score strong')).toHaveText('1')
    await page.getByRole('button', { name: 'Сохранить результат' }).click()
    await expect(page.getByText('Записано: 1 из 2.', { exact: false })).toBeVisible()
    await criteria.nth(1).click()
    await page.getByRole('button', { name: 'Сохранить результат' }).click()
    await expect(page.getByText('Задача засчитана.')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Решено', { exact: true })).toBeVisible()
  })

  test('последовательность в информатике принимается с запятыми', async ({ page }) => {
    await page.goto('./#/informatics/task/inf-26-01')
    await expect(page.getByRole('heading', { level: 1, name: 'Отбор и сортировка чисел' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Ответ' }).fill('9, 12, 18, 30')
    await page.getByRole('button', { name: 'Проверить ответ' }).click()
    await expect(page.locator('.answer-feedback')).toContainText('Верно')
  })

  test('фильтры сохраняются в адресе и переживают перезагрузку', async ({ page }) => {
    await page.goto('./#/math/tasks?number=6&difficulty=1')
    await expect(page.getByRole('heading', { level: 1, name: 'Банк задач' })).toBeVisible()
    await expect(page.getByText(/Найдено/)).toContainText('1 из 19')
    await expect(page.getByRole('heading', { name: 'Иррациональное уравнение' })).toBeVisible()
    await page.reload()
    await expect(page.getByText(/Найдено/)).toContainText('1 из 19')
    await expect(page.locator('.bank-number.is-active')).toHaveAttribute('title', 'Простейшие уравнения')
  })
})

test.describe('мобильный банк', () => {
  test('открывает фильтры по кнопке и решает задачу', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Только мобильный проект')
    await page.goto('./#/physics/tasks')
    await expect(page.getByRole('heading', { level: 1, name: 'Банк задач' })).toBeVisible()
    await expect(page.locator('.bank-filters')).toBeHidden()
    await page.getByRole('button', { name: /Фильтры/ }).click()
    await expect(page.locator('.bank-filters')).toBeVisible()
    await page.getByRole('button', { name: /7 Молекулярная физика/ }).click()
    await expect(page.getByText(/Найдено/)).toContainText('1 из 26')
    await page.getByRole('link', { name: 'Решать' }).click()
    await page.getByRole('textbox', { name: 'Ответ' }).fill('82800')
    await page.getByRole('button', { name: 'Проверить ответ' }).click()
    await expect(page.locator('.answer-feedback')).toContainText('Верно')
  })
})

test.describe('доступность и отображение', () => {
  const routes = ['/#/math', '/#/math/tasks', '/#/math/task/math-01-01', '/#/physics/tasks', '/#/informatics/task/inf-26-01']

  for (const route of routes) {
    test(`доступность ${route}`, async ({ page }) => {
      await page.goto(`./${route}`)
      await expect(page.locator('main h1').first()).toBeVisible()
      const result = await new AxeBuilder({ page }).analyze()
      const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
      expect(serious).toEqual([])
    })
  }

  test('нет переполнения на всех ширинах', async ({ page }) => {
    for (const route of routes) {
      await expectNoOverflow(page, `./${route}`)
    }
  })

  test('открытое решение и критерии не ломают доступность', async ({ page }) => {
    await page.goto('./#/math/task/math-13-01')
    await page.getByRole('button', { name: 'Показать решение и критерии' }).click()
    await expect(page.getByRole('heading', { name: 'Критерии оценивания' })).toBeVisible()
    const result = await new AxeBuilder({ page }).analyze()
    const serious = result.violations.filter((item) => item.impact === 'critical' || item.impact === 'serious')
    expect(serious).toEqual([])
  })
})
