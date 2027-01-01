import type { Page } from '@playwright/test'

/**
 * Waits for a pad to light. Playwright's own waits check about every 500 ms, which can
 * stay in step with a pattern that repeats every 1.5 s and miss every 0.1 s flash.
 */
export async function flash(page: Page, side: 'left' | 'right'): Promise<void> {
  await page.waitForFunction((side) => document.querySelector(`.pad.${side}`), side, { polling: 'raf', timeout: 10_000 })
}
