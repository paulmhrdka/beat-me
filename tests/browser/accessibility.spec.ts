import { expect, type Page } from '@playwright/test'
import { scan } from './scan'
import { test } from './test'

const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).first()

test('every screen passes the accessibility scan', async ({ page }) => {
  test.setTimeout(60_000)
  const wide = page.viewportSize()!.width >= 1000
  await page.goto('/')
  await expect(page.getByLabel('BPM', { exact: true })).toBeVisible()
  await scan(page, 'Metronome')
  await button(page, 'Click sound').click()
  await button(page, /^Beat 2/).click()
  await button(page, /^Beat 2/).click()
  await scan(page, 'Metronome with sound off and a muted beat')
  await button(page, 'Click sound').click()
  await page.locator('.pattern').click()
  await scan(page, 'Pattern sheet')
  await page.keyboard.press('Escape')
  await button(page, 'Start').click()
  await expect(page.getByText(/^Count-in/)).toBeVisible()
  await scan(page, 'Count-in')
  await expect(page.locator('.note.current')).toHaveCount(1)
  await scan(page, 'Playing')
  await button(page, 'Stop').click()

  await button(page, 'Settings').click()
  await scan(page, 'Settings')
  const day = 86_400_000
  const log = (daysAgo: number, clean: boolean) => ({
    id: `${daysAgo}`, date: Date.now() - daysAgo * day, patternId: 'p', patternName: 'P', subdivision: '1/16', bpm: 100 + daysAgo, clean, seconds: 90,
  })
  const file = { app: 'BeatMe', version: 1, exportedAt: Date.now(), settings: {}, patterns: [], sessions: [], logs: [log(1, true), log(2, false), log(9, true)] }
  await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await expect(page.getByRole('dialog')).toBeVisible()
  await scan(page, 'Restore warning')
  await button(page, 'Replace data').click()
  await button(page, 'Back').click()

  await tab(page, 'Progress')
  await expect(page.locator('circle')).not.toHaveCount(0)
  await scan(page, 'Progress')
  await button(page, /^More for P/).click()
  await button(page, 'Edit').click()
  await scan(page, 'Edit entry')
  await page.keyboard.press('Escape')

  await tab(page, 'Patterns')
  await scan(page, 'Patterns')
  await button(page, 'New pattern').click()
  await button(page, 'Save pattern').click()
  await button(page, 'Ghost').click()
  await scan(page, 'Pattern editor')
  if (wide) await tab(page, 'Practice')
  else await button(page, 'Back').click()
  await button(page, 'Discard changes').click()

  await tab(page, 'Practice')
  await scan(page, 'Practice')
  await button(page, 'New session').click()
  await page.getByLabel('Name').fill('Warmup')
  await button(page, 'Add block').click()
  await scan(page, 'Block editor')
  if (!wide) await button(page, 'Save block').click()
  await scan(page, 'Session editor')
  await button(page, 'Save session').click()
  await button(page, 'Start Warmup').click()
  await scan(page, 'Session player')
  await button(page, 'Skip').click()
  await expect(page.getByText('Session complete')).toBeVisible()
  await scan(page, 'Session complete')
})
