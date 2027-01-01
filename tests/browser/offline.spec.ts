import { expect, test } from '@playwright/test'
import { flash } from './flash'

test('opens and plays offline after the first load', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot reload a WebKit page offline')
  await page.goto('http://localhost:5198/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Start' }).click()
  await flash(page, 'right')
  expect(await page.evaluate(() => [...document.fonts].some((font) => font.status === 'loaded'))).toBe(true)
})
