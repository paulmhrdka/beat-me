import type { Page } from '@playwright/test'

/** Waits until the notes being played include this hand. Checks every frame: a phrase can last only 0.25 s. */
export async function shows(page: Page, side: 'left' | 'right'): Promise<void> {
  await page.waitForFunction((side) => document.querySelector(`.live .hit.${side}`), side, { polling: 'raf', timeout: 10_000 })
}
