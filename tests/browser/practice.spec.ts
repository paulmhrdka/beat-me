import { expect, type Page } from '@playwright/test'
import { flash } from './flash'
import { test } from './test'

const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()
const type = async (page: Page, label: string, value: number) => {
  await page.getByLabel(label, { exact: true }).fill(String(value))
  await page.getByLabel(label, { exact: true }).press('Enter')
}

test('the trainer steps up, holds at the target and is remembered', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Practice')
  await page.getByRole('switch', { name: 'Speed trainer' }).click()
  for (const [label, value] of [['Start', 240], ['Target', 200], ['Target', 255], ['Step', 10], ['Bars/step', 1]] as const) {
    await type(page, label, value)
  }
  await page.getByRole('button', { name: 'Start Single paradiddle' }).click()
  const trainer = page.getByRole('region', { name: 'Speed trainer' })
  await expect(trainer).toContainText('In 1 bar')
  await expect(trainer).toContainText('250')
  await expect(trainer).toContainText('Holding')
  await expect(trainer.locator('strong')).toHaveText('255')
  await expect(page.getByRole('button', { name: 'Tap tempo' })).toBeDisabled()
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.waitForTimeout(400)
  await page.reload()
  await expect(trainer.locator('strong')).toHaveText('240')
})

test('the target cannot be below the start', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Practice')
  await type(page, 'Target', 60)
  await expect(page.getByLabel('Target')).toHaveValue('80')
  await type(page, 'Start', 150)
  await expect(page.getByLabel('Target')).toHaveValue('150')
})

test('silent bars hide the lights unless the setting keeps them', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('BPM', { exact: true }).fill('240')
  await page.getByLabel('BPM', { exact: true }).press('Enter')
  await tab(page, 'Practice')
  await page.getByRole('switch', { name: 'Gap click' }).click()
  await type(page, 'Sounding bars', 1)
  await type(page, 'Silent bars', 8)
  await page.getByRole('button', { name: 'Start Single paradiddle' }).click()
  await expect(page.getByText('Silent bar', { exact: true })).toBeVisible()
  await expect(page.locator('.note.current')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Show L/R cue in silent bars' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await flash(page, 'right')
  await expect(page.getByText('Silent bar', { exact: true })).toHaveCount(0)
})

async function addBlock(page: Page, pattern: RegExp) {
  await page.getByRole('button', { name: 'Add block' }).click()
  await page.locator('.pattern').click()
  await page.getByRole('dialog').getByRole('button', { name: pattern }).click()
}

test('builds, reorders, saves, plays, pauses, skips and deletes a session', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'New session' }).click()
  await page.getByRole('button', { name: 'Save session' }).click()
  await expect(page.getByRole('alert')).toContainText('Enter a name')
  await page.getByLabel('Name').fill('Daily warmup')
  await page.getByRole('button', { name: 'Save session' }).click()
  await expect(page.getByRole('alert')).toContainText('Add a block')

  await addBlock(page, /Single stroke/)
  await type(page, 'BPM', 200)
  await page.getByRole('button', { name: 'Save block' }).click()
  await addBlock(page, /Double paradiddle/)
  await expect(page.getByRole('combobox', { name: 'Subdivision' })).toHaveValue('Sextuplet')
  await page.getByRole('combobox', { name: 'Time signature' }).selectOption('6/8')
  await expect(page.getByRole('combobox', { name: 'Subdivision' })).toHaveValue('1/16')
  await page.getByRole('button', { name: 'Speed trainer' }).click()
  await page.getByRole('button', { name: '1 minute longer' }).click()
  await page.getByRole('button', { name: 'Save block' }).click()
  await addBlock(page, /Double stroke/)
  await page.getByRole('button', { name: 'Save block' }).click()

  const names = page.locator('li .about')
  await expect(names).toHaveText([/Single stroke/, /Double paradiddle.*1\/16 · 80 to 120 BPM/s, /Double stroke/])
  const handle = (await page.locator('.handle').nth(2).boundingBox())!
  const top = (await page.locator('li').first().boundingBox())!
  await page.mouse.move(handle.x + 20, handle.y + 30)
  await page.mouse.down()
  await page.mouse.move(handle.x + 20, top.y + 100, { steps: 5 })
  await page.mouse.move(handle.x + 20, top.y + 20, { steps: 5 })
  await page.mouse.up()
  await expect(names).toHaveText([/Double stroke/, /Single stroke/, /Double paradiddle/])
  await page.getByRole('button', { name: 'More for block 1' }).click()
  await page.getByRole('button', { name: 'Move down' }).click()
  await expect(names).toHaveText([/Single stroke/, /Double stroke/, /Double paradiddle/])
  await page.getByRole('button', { name: 'Save session' }).click()

  await expect(page.getByText('3 blocks · 16 min')).toBeVisible()
  await page.reload()
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'Start Daily warmup' }).click()
  await expect(page.getByText('Block 1 of 3')).toBeVisible()
  await expect(page.getByText('Count-in, starts on right')).toBeVisible()
  await flash(page, 'left')
  await expect(page.getByRole('timer')).toHaveText('4:58')
  await page.getByRole('button', { name: 'Pause' }).click()
  const paused = await page.getByRole('timer').textContent()
  await page.waitForTimeout(500)
  await expect(page.getByRole('timer')).toHaveText(paused!)
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('Count-in, starts on right')).toBeVisible()
  await flash(page, 'right')
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('Block 2 of 3')).toBeVisible()
  await expect(page.getByText('Count-in, starts on right')).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('last block')).toBeVisible()
  await page.getByRole('button', { name: 'End' }).click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('Session complete')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: 'More for Daily warmup' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete session' }).click()
  await expect(page.getByText('No sessions yet')).toBeVisible()
})

test('a three-block session runs to the end untouched, and leaving the app pauses it', async ({ page }) => {
  await page.goto('/')
  // Blocks of 2 seconds. The editor only offers whole minutes.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const block = {
      pattern: { id: 'x', name: 'Quick', subdivision: '1/16', groups: [[{ hand: 'R', level: 'accent' }, { hand: 'L', level: 'ghost' }]] },
      signature: '4/4', subdivision: '1/16', minutes: 2 / 60, bpm: 240,
      trainerOn: false, trainer: { start: 80, target: 120, step: 5, bars: 8 }, gapOn: false, gap: { sounding: 3, silent: 1 },
    }
    const request = indexedDB.open('beatme')
    request.onsuccess = () => {
      const change = request.result.transaction('sessions', 'readwrite')
      change.objectStore('sessions').put({ id: 's', name: 'Quick', blocks: [1, 2, 3].map((id) => ({ ...block, id })) })
      change.oncomplete = () => (request.result.close(), resolve())
      change.onerror = () => reject(change.error)
    }
  }))
  await page.reload()
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'Start Quick' }).click()
  await flash(page, 'right')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  })
  await expect(page.getByText('Paused because the app was interrupted')).toBeVisible()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('Block 2 of 3')).toBeVisible()
  await expect(page.getByText('Block 3 of 3')).toBeVisible()
  await expect(page.getByText('Session complete')).toBeVisible()
})
