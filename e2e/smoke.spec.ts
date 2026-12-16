import { expect, test } from '@playwright/test'

test('la portada carga bajo /respardy/', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Respardy' })).toBeVisible()
})
