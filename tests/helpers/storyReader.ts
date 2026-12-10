import { expect, type Page } from '@playwright/test'

/**
 * Opens the Sea friends story fixture and waits until the book has finished
 * opening. Phones hide the story controls; `showControls` reveals them.
 */
export async function openStoryReader(
  page: Page,
  { showControls = false } = {}
) {
  await page.goto('/tests/fixtures/story-reader.html')
  await page.getByRole('button', { name: 'Read Sea friends' }).click()
  const reader = page.getByRole('dialog')
  await expect(reader).toHaveAttribute('data-story-opening', 'false')
  if (showControls) {
    const controls = page.getByRole('button', { name: 'Show story controls' })
    if (await controls.isVisible()) await controls.click()
  }
  return reader
}
