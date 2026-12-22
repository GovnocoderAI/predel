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
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveScreenshot(`home-${theme}.png`, {
        fullPage: true,
        animations: 'disabled',
        maxDiffPixelRatio: 0.02,
      })
    })
  }
})
