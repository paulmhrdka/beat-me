import { expect } from '@playwright/test'
import { shows } from './hand'
import { test } from './test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('counts in, shows the sticking beat by beat, and stops', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Count-in, starts on right')).toBeVisible()
  await shows(page, 'right')
  await shows(page, 'left')
  const notes = page.locator('.notes')
  await expect(notes).toHaveText(/^R\s*L\s*R\s*R$/)
  await expect(notes).toHaveText(/^L\s*R\s*L\s*L$/)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.locator('.live')).toHaveCount(0)
  await expect(notes).toHaveText(/^R\s*L\s*R\s*R$/)
  await expect(page.locator('.next')).toHaveText(/^Next\s*L\s*R\s*L\s*L$/)
})

test('lights each note of the beat in turn, one at a time', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('.live').waitFor()
  for (const place of [0, 1, 2, 3, 0]) {
    await page.waitForFunction((place) => {
      const lit = [...document.querySelectorAll('.live .hit')].flatMap((hit, i) => (hit.classList.contains('current') ? [i] : []))
      return lit.length === 1 && lit[0] === place
    }, place, { polling: 'raf' })
  }
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.locator('.hit.current')).toHaveCount(0)
})

test('with Reduce Motion, lights fast notes in groups', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('.live').waitFor()
  for (const places of ['0,1', '2,3', '0,1']) {
    await page.waitForFunction((places) => {
      const lit = [...document.querySelectorAll('.live .hit')].flatMap((hit, i) => (hit.classList.contains('current') ? [i] : []))
      return lit.join() === places
    }, places, { polling: 'raf' })
  }
})

test('changes everything while playing, without stopping', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click()
  await shows(page, 'right')
  await page.getByRole('button', { name: 'Add 5 BPM' }).click()
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('85')
  await page.getByRole('combobox', { name: 'Subdivision' }).selectOption('1/32')
  await expect(page.locator('.notes .hit')).toHaveCount(8)
  await shows(page, 'left')
  await page.getByRole('combobox', { name: 'Subdivision' }).selectOption('Sextuplet')
  await page.getByRole('combobox', { name: 'Time signature' }).selectOption('7/8')
  await expect(page.getByRole('combobox', { name: 'Subdivision' })).toHaveValue('1/16')
  await expect(page.getByRole('button', { name: /^Beat \d/ })).toHaveCount(7)
  await page.getByRole('button', { name: 'Beat 1: Accent' }).click()
  await page.getByRole('button', { name: 'Beat 1: Normal' }).click()
  await expect(page.getByRole('button', { name: 'Beat 1: Muted' })).toBeVisible()
  await page.locator('.pattern').click()
  await page.getByRole('dialog').getByRole('button', { name: /Five stroke roll/ }).click()
  await expect(page.locator('.pattern')).toContainText('Five stroke roll')
  await shows(page, 'left')
  await page.locator('.pattern').click()
  await page.getByRole('dialog').getByRole('button', { name: /No pattern/ }).click()
  await expect(page.locator('.count')).toContainText('Beat')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
})

test('typed tempo is limited to 30 to 260, and nonsense is ignored', async ({ page }) => {
  const bpm = page.getByLabel('BPM', { exact: true })
  for (const [typed, result] of [['999', '260'], ['5', '30'], ['abc', '30'], ['', '30'], ['120', '120']] as const) {
    // Focusing selects the old number, so typing replaces it.
    await bpm.focus()
    await page.keyboard.press('Backspace')
    await page.keyboard.type(typed)
    await bpm.press('Enter')
    await expect(bpm).toHaveValue(result)
  }
})

test('settings return after reopening', async ({ page }) => {
  await page.getByRole('button', { name: 'Add 5 BPM' }).click()
  await page.getByRole('combobox', { name: 'Time signature' }).selectOption('6/8')
  await page.getByRole('button', { name: 'Beat 4: Normal' }).click()
  await page.locator('.pattern').click()
  await page.getByRole('dialog').getByRole('button', { name: /Double stroke/ }).click()
  await page.getByRole('button', { name: 'Hand sounds' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('combobox', { name: 'Click sound' }).selectOption('Tick')
  await page.getByRole('button', { name: '2 bars' }).click()
  await page.waitForTimeout(500)
  await page.reload()
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('85')
  await expect(page.getByRole('combobox', { name: 'Time signature' })).toHaveValue('6/8')
  await expect(page.getByRole('button', { name: 'Beat 4: Muted' })).toBeVisible()
  await expect(page.locator('.pattern')).toContainText('Double stroke')
  await expect(page.getByRole('button', { name: 'Hand sounds' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('combobox', { name: 'Click sound' })).toHaveValue('Tick')
  await expect(page.getByRole('button', { name: '2 bars' })).toHaveAttribute('aria-pressed', 'true')
})

test('the sound buttons say what they turn off', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1000, 'The desktop top bar has icons only')
  await expect(page.getByRole('button', { name: 'Click sound' })).toHaveText('Click')
  await expect(page.getByRole('button', { name: 'Hand sounds' })).toHaveText('Hand')
  await page.getByRole('button', { name: 'Click sound' }).click()
  await expect(page.getByRole('button', { name: 'Click sound' })).toHaveAttribute('aria-pressed', 'false')
})

test('leaving the app stops playback', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click()
  await shows(page, 'right')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  })
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page.getByText('Stopped because you left the app.')).toBeVisible()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Stopped because you left the app.')).toHaveCount(0)
})

test('a plain metronome does not ask for longer practice', async ({ page }) => {
  await page.locator('.pattern').click()
  await page.getByRole('dialog').getByRole('button', { name: /No pattern/ }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.count')).toContainText('Beat')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveCount(0)
})

for (const [width, height] of [[360, 640], [375, 667], [393, 852], [852, 393]] as const) {
  test(`every control is in reach at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // Opened at this size, as on a phone. A resize takes a moment to change the layout.
    await page.reload()
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
    const problems = () => page.evaluate(() => {
      const main = document.querySelector('main')!
      const right = main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight)
      return [...main.querySelectorAll('button, select, input')].flatMap((control) => {
        const box = control.getBoundingClientRect()
        const name = control.getAttribute('aria-label') ?? control.textContent!.trim()
        // Near the top and bottom edges too, where the Start button or the tab bar could cover part of it.
        const covered = [box.top + 3, box.bottom - 3].some((y) => !control.contains(document.elementFromPoint(box.left + box.width / 2, y)))
        return [...(covered ? [`${name} is covered`] : []), ...(box.right > right + 0.5 ? [`${name} sticks out`] : [])]
      })
    })
    expect(await problems()).toEqual([])
    await page.getByLabel('BPM', { exact: true }).fill('260')
    await page.getByLabel('BPM', { exact: true }).press('Enter')
    expect(await page.getByLabel('BPM', { exact: true }).evaluate((input) => input.scrollWidth - input.clientWidth)).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: 'Start' }).click()
    await shows(page, 'right')
    expect(await problems()).toEqual([])
  })
}
