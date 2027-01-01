import { expect, test as base } from '@playwright/test'

/** Fails a test when the page reports any error. */
export const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    // Run as the installed app. Otherwise WebKit gets the install reminder.
    await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }) })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.stack ? `${error.message}\n${error.stack}` : error.message))
    await use(errors)
    expect(errors).toEqual([])
  }, { auto: true }],
})
