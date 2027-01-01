import { readFile } from 'node:fs/promises'
import { expect, type Page } from '@playwright/test'
import { scan } from './scan'
import { test } from './test'

const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()

/** Runs the audio clock 4 times as fast, so a minute of practice takes 15 seconds. */
const speedUp = (page: Page) => page.addInitScript(() => {
  const clock = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')!
  Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { get() { return clock.get!.call(this) * 4 } })
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (time = 0) { start.call(this, time / 4) }
})

const day = 86_400_000
const log = (daysAgo: number, bpm: number, clean = true, patternId = 'single-paradiddle', patternName = 'Single paradiddle') => ({
  id: `log-${daysAgo}-${bpm}`, date: Date.now() - daysAgo * day, patternId, patternName, subdivision: '1/16', bpm, clean, seconds: 420,
})

/** Puts data in place through the app's own restore. */
async function restore(page: Page, change: object) {
  await page.getByRole('button', { name: 'Settings' }).click()
  const file = { app: 'Paradido', version: 1, exportedAt: Date.now(), settings: {}, patterns: [], sessions: [], logs: [], ...change }
  await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.getByRole('button', { name: 'Replace data' }).click()
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
}

test('a minute of practice asks if it was clean, and the answer becomes a record', async ({ page }) => {
  await speedUp(page)
  await page.goto('/')
  await tab(page, 'Progress')
  await expect(page.getByText('No clean tempos yet')).toBeVisible()
  await tab(page, 'Metronome')
  // Too short to ask about.
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.live')).toHaveCount(1)
  await page.getByRole('button', { name: 'Stop' }).click()
  const tooShort = page.getByText('Practice for at least 1 minute to log it.')
  await expect(tooShort).toBeVisible()

  await page.getByRole('button', { name: 'Start' }).click()
  await expect(tooShort).toHaveCount(0)
  await page.waitForTimeout(17_500)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText(/^1 min \d+ sec on the metronome$/)).toBeVisible()
  await expect(page.getByText('Single paradiddle · 1/16')).toBeVisible()
  await expect(page.locator('output')).toHaveText('80')
  await page.getByRole('button', { name: '1 BPM slower' }).click()
  await page.getByRole('button', { name: '1 BPM slower' }).click()
  await expect(page.getByText('Last BPM was 80')).toBeVisible()
  await scan(page, 'Result')
  await page.getByRole('button', { name: 'Clean' }).click()
  await expect(tooShort).toHaveCount(0)
  await tab(page, 'Progress')
  await expect(page.locator('.best strong')).toHaveText('78')
  await page.reload()
  await tab(page, 'Progress')
  await expect(page.locator('.best strong')).toHaveText('78')
  await expect(page.getByText('1/16 · 78 BPM · 1 min')).toBeVisible()
})

test('after a speed trainer, the result starts from the last full step', async ({ page }) => {
  test.setTimeout(60_000)
  await speedUp(page)
  await page.goto('/')
  await tab(page, 'Practice')
  await page.getByRole('switch', { name: 'Speed trainer' }).click()
  await page.getByLabel('Bars/step').fill('10')
  await page.getByLabel('Bars/step').press('Enter')
  await page.getByRole('button', { name: 'Start Single paradiddle' }).click()
  // 90 BPM plays from 58 to 85 seconds.
  await page.waitForTimeout(18_000)
  await expect(page.getByRole('region', { name: 'Speed trainer' }).locator('strong')).toHaveText('90')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.locator('output')).toHaveText('85')
  await expect(page.getByText('Last full step')).toBeVisible()
  await page.getByRole('button', { name: '1 BPM faster' }).click()
  await expect(page.getByText('Last full step was 85')).toBeVisible()
})

test('a session asks once per pattern, after it ends', async ({ page }) => {
  test.setTimeout(75_000)
  await speedUp(page)
  await page.goto('/')
  const block = (id: string, name: string, bpm: number) => ({
    id, pattern: { id: name, name, subdivision: '1/16', groups: [[{ hand: 'R', level: 'accent' }, { hand: 'L', level: 'normal' }]] },
    signature: '2/4', subdivision: '1/16', minutes: 1, bpm,
    trainerOn: false, trainer: { start: 80, target: 120, step: 5, bars: 8 }, gapOn: false, gap: { sounding: 3, silent: 1 },
  })
  await restore(page, { sessions: [{ id: 's', name: 'Two', blocks: [block('a', 'First', 120), block('b', 'Second', 100)] }] })
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'Start Two' }).click()
  await expect(page.getByText('Session complete')).toBeVisible({ timeout: 50_000 })
  await expect(page.getByText('Two, pattern 1 of 2')).toBeVisible()
  await expect(page.getByText('First · 1/16')).toBeVisible()
  await expect(page.locator('output')).toHaveText('120')
  await page.getByRole('button', { name: 'Not yet' }).click()
  await expect(page.getByText('Two, pattern 2 of 2')).toBeVisible()
  await expect(page.locator('output')).toHaveText('100')
  await page.getByRole('button', { name: 'Skip' }).click()
  await tab(page, 'Progress')
  await expect(page.getByText('Not yet')).toHaveCount(1)
  await expect(page.locator('li')).toHaveCount(1)
})

for (const [name, bpm, frameMs, freezeMs] of [
  ['at a tempo whose beats add up to just under 60 seconds', 88, 0, 0],
  ['when the screen misses beats', 120, 400, 0],
  ['when the page freezes for longer than notes are booked ahead', 120, 0, 300],
] as const) {
  test(`a one-minute block is asked about ${name}`, async ({ page }) => {
    test.setTimeout(60_000)
    await speedUp(page)
    await page.addInitScript(([frameMs, freezeMs]) => {
      if (frameMs) window.requestAnimationFrame = (callback) => window.setTimeout(() => callback(performance.now()), frameMs)
      if (freezeMs) setInterval(() => { for (const end = performance.now() + freezeMs; performance.now() < end;); }, 3000)
    }, [frameMs, freezeMs] as const)
    await page.goto('/')
    const block = {
      id: 'a', pattern: { id: 'p', name: 'First', subdivision: '1/16', groups: [[{ hand: 'R', level: 'accent' }, { hand: 'L', level: 'normal' }]] },
      signature: '4/4', subdivision: '1/16', minutes: 1, bpm,
      trainerOn: false, trainer: { start: 80, target: 120, step: 5, bars: 8 }, gapOn: false, gap: { sounding: 3, silent: 1 },
    }
    await restore(page, { sessions: [{ id: 's', name: 'One', blocks: [block] }] })
    await tab(page, 'Practice')
    await page.getByRole('button', { name: 'Start One' }).click()
    await expect(page.getByText('Session complete')).toBeVisible({ timeout: 40_000 })
    await expect(page.getByText('Was it clean?')).toBeVisible()
  })
}

test('records and the chart follow new, edited and deleted entries', async ({ page }) => {
  await page.goto('/')
  await restore(page, { logs: [log(0, 110), log(7, 128), log(14, 100), log(3, 140, false), log(1, 90, true, 'gone', 'Deleted pattern')] })
  await tab(page, 'Progress')
  const best = page.locator('.best strong')
  await expect(best).toHaveText('128')
  await expect(page.locator('circle')).toHaveCount(3)
  await expect(page.locator('.record, .pick')).toHaveText([/Single paradiddle.*128/, /Deleted pattern.*90/])

  await page.getByRole('button', { name: /^More for Single paradiddle/ }).nth(1).click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Clean', exact: true }).click()
  await page.getByLabel('BPM', { exact: true }).fill('150')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(best).toHaveText('150')

  await page.getByRole('button', { name: /^More for Single paradiddle/ }).nth(1).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('button', { name: 'Delete entry' }).click()
  await expect(best).toHaveText('128')

  // On desktop the records are always next to the chart.
  const change = page.getByRole('button', { name: 'Change' })
  if (await change.isVisible()) await change.click()
  await page.getByRole('button', { name: /^Deleted pattern/ }).click()
  await expect(best).toHaveText('90')
  await expect(page.locator('circle')).toHaveCount(1)
})

test('export, erase and restore bring back identical data', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true }) })
  await page.goto('/')
  await restore(page, {
    settings: { bpm: 133, patternId: 'custom-1' }, logs: [log(0, 110), log(9, 95, false)],
    patterns: [{ id: 'custom-1', name: 'Mine', subdivision: '1/8', groups: [[{ hand: 'L', level: 'ghost' }, { hand: 'R', level: 'accent' }]] }],
  })
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByText('Never')).toBeVisible()
  const save = async () => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^paradido-backup-\d{4}-\d\d-\d\d\.json$/)
    return JSON.parse(await readFile((await file.path())!, 'utf8'))
  }
  const first = await save()
  await expect(page.getByText('Never')).toHaveCount(0)
  await page.waitForTimeout(400)

  await page.goto('/icon-192.png')
  await page.evaluate(() => new Promise((resolve) => (indexedDB.deleteDatabase('paradido').onsuccess = resolve)))
  await page.goto('/')
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('80')
  await restore(page, first)
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('133')
  await expect(page.locator('.pattern')).toContainText('Mine')
  await page.reload()
  await page.getByRole('button', { name: 'Settings' }).click()
  const second = await save()
  for (const file of [first, second]) {
    file.exportedAt = file.settings.lastBackup = 0
  }
  expect(second).toEqual(first)
})

test('sharing the backup: a cancelled share is not a backup', async ({ page }) => {
  await page.addInitScript(() => {
    let calls = 0
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', {
      value: async () => { if (calls++ === 0) throw new DOMException('closed', 'AbortError') }, configurable: true,
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Export' }).click()
  await page.waitForTimeout(200)
  await expect(page.getByText('Never')).toBeVisible()
  await page.getByRole('button', { name: 'Export' }).click()
  await expect(page.getByText('Never')).toHaveCount(0)
})

test('an invalid file changes nothing', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Add 5 BPM' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"Paradido"}') })
  await expect(page.getByText('This file can’t be restored')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('85')
})

test('Safari on iPhone suggests installing before saving, once, without blocking', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: false }) })
  await page.goto('/')
  await tab(page, 'Patterns')
  await expect(page.getByText('Install Paradido first')).toHaveCount(0)
  await page.getByRole('button', { name: 'New pattern' }).click()
  await expect(page.getByText('Install Paradido first')).toBeVisible()
  await page.getByRole('button', { name: 'Not now' }).click()
  await page.getByLabel('Name').fill('Mine')
  await page.getByRole('button', { name: 'Save pattern' }).click()
  await page.getByRole('button', { name: 'New pattern' }).click()
  await expect(page.getByLabel('Name')).toBeVisible()
  await expect(page.getByText('Install Paradido first')).toHaveCount(0)
})
