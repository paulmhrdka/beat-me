import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Names, roles and 4.5:1 contrast. */
export async function scan(page: Page, screen: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target} ${node.any[0]?.message ?? node.failureSummary}`))
  expect.soft(found, screen).toEqual([])
}
