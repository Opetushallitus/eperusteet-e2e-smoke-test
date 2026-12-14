import { Page, test, expect } from '@playwright/test';
import { CI_baseUrl, DEFAULT_VALUES } from "../../utils/defaultvalues";
import { login, waitMedium, waitSmall } from "../../utils/commonmethods";

export const testAutomationPrefix = 'TestAutomation ';

export interface TestData {
  page: Page;
  projektiNimi?: string;
  opsNimi?: string;
  pohjaNimi?: string;
  perusteDiaari?: string;
  koulutustyyppi: string;
  url?: string;
  julkinenKoosteUrl?: string;
  pdfLkm?: number;
};

export async function archiveFoundation(browser: any, url: string, nimi: string) {
  let page = await browser.newPage();
  await login(page, url)
  await page.goto(url);
  await expect(page.locator('body')).toContainText(nimi);
  await expect(page.locator('body')).toContainText('Lisätoiminnot');
  await page.getByText('Lisätoiminnot').click();
  await page.locator('.ep-dropdown-item').filter({ hasText: 'Arkistoi peruste' }).click();
  await page.getByRole('button', { name: 'Kyllä' }).click();
  await expect(page.locator('body')).toContainText('arkistoitu', { ignoreCase: true, timeout: 600_000 });
  await page.close();
}

export async function archiveCurriculum(browser: any, url: string, nimi: string) {
  const page = await browser.newPage();
  await login(page, url);
  await archiveCurriculumOnPage(page, url);
  await page.close();
}

export async function archiveCurriculumOnPage(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('body')).toContainText('Lisätoiminnot');
  await page.getByText('Lisätoiminnot').click();
  await page.locator('.ep-dropdown-item').filter({ hasText: 'Arkistoi' }).click();
  await page.getByRole('button', { name: 'Kyllä' }).click();
  await expect(page.locator('body')).toContainText(/Arkistoitu onnistuneesti|Suunnitelma arkistoitu/, { timeout: 600_000 });
}
