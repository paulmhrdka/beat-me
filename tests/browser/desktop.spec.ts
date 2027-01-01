import { expect, type Page } from '@playwright/test'
import { shows } from './hand'
import { test } from './test'

const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()
const library = (page: Page) => page.getByRole('complementary')
const bpm = (page: Page) => page.getByLabel('BPM', { exact: true })

test('keyboard: Space plays, arrows change the tempo and T taps it', async ({ page }) => {
  await page.goto('/')
  await expect(bpm(page)).toHaveValue('80')
  await page.keyboard.press('ArrowUp')
  await expect(bpm(page)).toHaveValue('81')
  await page.keyboard.press('Shift+ArrowDown')
  await expect(bpm(page)).toHaveValue('76')
  // A clicked button keeps the focus, but Space still means start.
  await page.getByRole('button', { name: 'Add 5 BPM' }).click()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(bpm(page)).toHaveValue('81')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  // With the keyboard on a button, Space presses that button.
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Add 1 BPM' }).focus()
  await page.keyboard.press('Space')
  await expect(bpm(page)).toHaveValue('82')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  // Keys typed in a field are not shortcuts.
  await bpm(page).focus()
  await page.keyboard.type('140')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await bpm(page).fill('140')
  await page.keyboard.press('Enter')
  await expect(bpm(page)).toHaveValue('140')
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('t')
    await page.waitForTimeout(480)
  }
  const tapped = Number(await bpm(page).inputValue())
  expect(tapped).toBeGreaterThan(100)
  expect(tapped).toBeLessThan(130)
})

test('the library changes the pattern while it plays, and offers no pattern', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await library(page).getByRole('button', { name: /^Triple stroke/ }).click()
  await expect(page.locator('.pattern')).toContainText('Triple stroke')
  await expect(page.getByRole('combobox', { name: 'Subdivision' })).toHaveValue('Triplet')
  await shows(page, 'left')
  await library(page).getByRole('button', { name: /^No pattern/ }).click()
  await expect(page.locator('.pattern')).toContainText('No pattern')
  await page.getByRole('button', { name: 'Stop' }).click()
})

test('patterns: view, duplicate, edit beside the list, guard unsaved changes, use and delete', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Patterns')
  await expect(page.getByRole('heading', { name: 'Single paradiddle' })).toBeVisible()
  await page.getByRole('button', { name: 'Play preview' }).click()
  await expect(page.locator('.note.current')).toHaveCount(1)
  await library(page).getByRole('button', { name: /^Double stroke/ }).click()
  await expect(page.getByRole('button', { name: 'Play preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Duplicate and edit' }).click()
  await page.getByLabel('Name').fill('Mine')
  // Every way out asks first.
  for (const leave of [
    () => tab(page, 'Progress'),
    () => page.getByRole('button', { name: 'Settings' }).click(),
    () => library(page).getByRole('button', { name: /^Single stroke/ }).click(),
  ]) {
    await leave()
    await expect(page.getByText('Discard changes?')).toBeVisible()
    await page.getByRole('button', { name: 'Keep editing' }).click()
  }
  await page.getByRole('button', { name: 'Save pattern' }).click()
  await expect(page.getByRole('heading', { name: 'Mine' })).toBeVisible()
  await page.getByRole('button', { name: 'Use in metronome' }).click()
  await expect(page.locator('.pattern')).toContainText('Mine')

  await tab(page, 'Patterns')
  await library(page).getByRole('button', { name: /^Mine/ }).click()
  await page.getByLabel('Name').fill('Lost')
  await tab(page, 'Progress')
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByText('No clean tempos yet')).toBeVisible()
  await tab(page, 'Patterns')
  await library(page).getByRole('button', { name: /^Mine/ }).click()
  await page.getByRole('button', { name: 'Delete pattern' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete pattern' }).click()
  await expect(library(page).getByRole('button', { name: /^Mine/ })).toHaveCount(0)
})

test('a session is built with its blocks alongside, saved and played', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'New session' }).click()
  await page.getByLabel('Name').fill('Desk')
  await page.getByRole('button', { name: 'Add block' }).click()
  await expect(page.getByRole('heading', { name: 'Block 1 of 1' })).toBeVisible()
  await page.getByRole('button', { name: '1 minute longer' }).click()
  await page.getByRole('button', { name: 'Add block' }).click()
  await expect(page.getByRole('heading', { name: 'Block 2 of 2' })).toBeVisible()
  await page.getByLabel('BPM', { exact: true }).fill('150')
  await page.getByRole('button', { name: 'Save session' }).click()
  await expect(page.getByText(/^2 blocks · \d+ min$/)).toBeVisible()
  await page.reload()
  await tab(page, 'Practice')
  await page.getByRole('button', { name: /^Desk/ }).click()
  await expect(page.locator('li').nth(1)).toContainText('150 BPM')
  // Opening it is not a change.
  await tab(page, 'Metronome')
  await expect(page.getByText('Discard changes?')).toHaveCount(0)
  await tab(page, 'Practice')
  await page.getByRole('button', { name: 'Start Desk' }).click()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await shows(page, 'right')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(library(page).locator('[aria-current=step]')).toContainText('150 BPM')
  await page.getByRole('button', { name: 'End' }).click()
  await page.getByRole('button', { name: 'End session' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
})

test('resizing to the phone layout and back keeps unsaved edits', async ({ page }) => {
  await page.goto('/')
  await tab(page, 'Patterns')
  await page.getByRole('button', { name: 'New pattern' }).click()
  await page.getByLabel('Name').fill('Half done')
  await page.setViewportSize({ width: 820, height: 1180 })
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Half done')
  await page.setViewportSize({ width: 1180, height: 820 })
  await expect(library(page)).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Half done')
})

for (const [width, height] of [[1000, 700], [1440, 900], [1920, 1080]] as const) {
  test(`nothing sticks out sideways at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    for (const name of ['Metronome', 'Patterns', 'Practice', 'Progress']) {
      await tab(page, name)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    }
  })
}
