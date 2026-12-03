import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { DEFAULT_VALUES } from '../../utils/defaultvalues';

test('Opintopolku: hakuteksti ja toistuvat koulutustyyppisuodattimet välittyvät hakuun', async ({ page }) => {
  await page.goto(DEFAULT_VALUES.julkinenVstKoosteUrlUrl);
  const search = page.locator('.paikalliset').getByRole('searchbox', { name: 'Hae opetussuunnitelmaa' });
  const query = `Åbo ääkköset ${randomUUID()}`;

  for (const name of [query, '']) {
    const [response] = await Promise.all([
      page.waitForResponse(response => {
        const url = new URL(response.url());
        return url.pathname.endsWith('/api/julkinen/opetussuunnitelmat/julkaisut')
          && (url.searchParams.get('nimi') ?? '') === name;
      }, { timeout: 30_000 }),
      search.fill(name),
    ]);

    expect(response.ok()).toBeTruthy();
    const params = new URL(response.url()).searchParams;
    expect(params.getAll('koulutustyyppi')).toEqual(['koulutustyyppi_10', 'koulutustyyppi_35']);
    expect(params.getAll('jotpatyyppi')).toEqual(['NULL', 'VST']);
    expect(params.getAll('nimi').filter(Boolean)).toEqual(name ? [name] : []);
    if (name) {
      await expect(page.locator('.opetussuunnitelma-container')).toContainText('Ei hakutuloksia');
    } else {
      await expect(page.locator('.opetussuunnitelma-container .oph-spinner')).toHaveCount(0);
    }
  }
});
