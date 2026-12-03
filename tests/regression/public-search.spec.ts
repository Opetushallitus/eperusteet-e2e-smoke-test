import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { DEFAULT_VALUES } from '../../utils/defaultvalues';

test('Opintopolku: ääkkösiä sisältävä haku ja haun tyhjentäminen', async ({ page }) => {
  await page.goto(DEFAULT_VALUES.julkinenVstKoosteUrlUrl);
  const search = page.locator('.paikalliset').getByRole('searchbox', { name: 'Hae opetussuunnitelmaa' });
  const results = page.locator('.opetussuunnitelma-container');
  const noResults = results.getByText('Ei hakutuloksia', { exact: true });
  const firstResult = results.getByRole('link').first();
  const searchInAddress = (url: URL) => new URLSearchParams(url.hash.split('?')[1]).get('haku');
  const query = `Åbo ääkköset ${randomUUID()}`;

  await expect(firstResult.or(noResults)).toBeVisible();
  const unfilteredResults = await firstResult.isVisible() ? firstResult : noResults;

  await search.fill(query);
  await expect(page).toHaveURL(url => searchInAddress(url) === query);
  await expect(noResults).toBeVisible();

  await search.clear();
  await expect(page).toHaveURL(url => searchInAddress(url) === null);
  await expect(unfilteredResults).toBeVisible();
});
