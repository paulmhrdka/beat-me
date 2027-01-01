import { expect, type Page } from '@playwright/test'
import { shows } from './hand'
import { test } from './test'

const openPatterns = (page: Page) => page.getByRole('navigation').getByRole('button', { name: 'Patterns' }).click()

for (const count of [2, 16]) {
  test(`a custom pattern of ${count} notes saves, plays and reloads`, async ({ page }) => {
    await page.goto('/')
    await openPatterns(page)
    await page.getByRole('button', { name: 'New pattern' }).click()
    const change = page.getByRole('button', { name: count < 4 ? 'Remove a note' : 'Add a note' })
    for (let i = 0; i < Math.abs(count - 4); i++) await change.click()
    await expect(change).toBeDisabled()

    await page.getByRole('button', { name: 'Note 1: right, normal' }).click()
    await page.getByRole('button', { name: 'Accent', exact: true }).click()
    await page.getByRole('button', { name: 'Note 2: left, normal' }).click()
    await page.getByRole('button', { name: 'Right', exact: true }).click()
    await page.getByRole('button', { name: 'Ghost', exact: true }).click()

    await page.getByRole('button', { name: 'Save pattern' }).click()
    await expect(page.getByRole('alert')).toContainText('Enter a name')
    await page.getByLabel('Name').pressSequentially('My warmup')
    await page.getByRole('button', { name: 'Save pattern' }).click()
    // The list appears once the pattern is stored.
    await expect(page.getByText('9 patterns · 1 custom')).toBeVisible()

    await page.reload()
    await openPatterns(page)
    await expect(page.getByText('9 patterns · 1 custom')).toBeVisible()
    await page.getByRole('button', { name: /^My warmup/ }).click()
    // Two notes repeat within a beat.
    const marks = count === 2 ? 2 : 1
    await expect(page.locator('.notes .hit')).toHaveCount(4)
    await expect(page.locator('.notes .accent')).toHaveText(Array(marks).fill('R'))
    await expect(page.locator('.notes .ghost')).toHaveText(Array(marks).fill('(R)'))
    await page.getByRole('button', { name: 'Start' }).click()
    await shows(page, 'right')
  })
}

test('the preview follows edits, and leaving asks before losing them', async ({ page }) => {
  await page.goto('/')
  await openPatterns(page)
  await page.getByRole('button', { name: 'New pattern' }).click()
  await page.getByRole('button', { name: 'Play preview' }).click()
  await expect(page.locator('.grid .current')).toHaveCount(1)
  await page.getByRole('button', { name: 'Left', exact: true }).click()
  await page.getByRole('button', { name: 'Add a note' }).click()
  await page.getByRole('combobox', { name: 'Suggested subdivision' }).selectOption('Triplet')
  await expect(page.locator('.grid .current')).toHaveCount(1)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(page.getByRole('button', { name: 'Note 5: right, normal' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByText('8 patterns · 0 custom')).toBeVisible()
  await page.getByRole('navigation').getByRole('button', { name: 'Metronome' }).click()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
})

test('built-ins can only be duplicated; copies can be edited and deleted', async ({ page }) => {
  await page.goto('/')
  await openPatterns(page)
  await page.getByRole('button', { name: 'More for Double paradiddle' }).click()
  await expect(page.getByRole('dialog').getByRole('button')).toHaveText(['Duplicate'])
  await page.getByRole('button', { name: 'Duplicate' }).click()
  await page.getByRole('button', { name: 'Save pattern' }).click()

  await page.getByRole('button', { name: 'More for Double paradiddle copy' }).click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Name').fill('Doubles')
  await page.getByRole('button', { name: 'Save pattern' }).click()
  await page.getByRole('button', { name: /^Doubles/ }).click()
  await expect(page.locator('.pattern')).toContainText('Doubles')
  await expect(page.getByRole('combobox', { name: 'Subdivision' })).toHaveValue('Sextuplet')
  await expect(page.locator('.hit')).toHaveCount(12)

  await openPatterns(page)
  await page.getByRole('button', { name: 'More for Doubles' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Keep pattern' }).click()
  await expect(page.getByText('1 custom')).toBeVisible()
  await page.getByRole('button', { name: 'More for Doubles' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete pattern' }).click()
  await expect(page.getByText('0 custom')).toBeVisible()
  await page.getByRole('navigation').getByRole('button', { name: 'Metronome' }).click()
  await expect(page.locator('.pattern')).toContainText('No pattern')
  await page.reload()
  await openPatterns(page)
  await expect(page.getByText('8 patterns · 0 custom')).toBeVisible()
})

test('settings saved by the previous version survive the storage upgrade', async ({ page }) => {
  await page.goto('/icon-192.png')
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('paradido', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('settings').put({ bpm: 137, patternId: 'double-stroke' }, 'last')
    request.onsuccess = () => (request.result.close(), resolve())
    request.onerror = () => reject(request.error)
  }))
  await page.goto('/')
  await expect(page.getByLabel('BPM', { exact: true })).toHaveValue('137')
  await expect(page.locator('.pattern')).toContainText('Double stroke')
})
