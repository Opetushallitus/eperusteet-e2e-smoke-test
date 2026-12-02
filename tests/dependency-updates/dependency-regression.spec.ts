import { randomInt, randomUUID } from 'node:crypto';
import { BrowserContext, expect, Page, test } from '@playwright/test';
import { startEditMode } from '../../utils/commonmethods';
import { koulutustoimija } from '../../utils/defaultvalues';
import { ammatillinenPerusteYhdellaTutkinnonOsalla, createToteutussuunnitelma } from '../sisallot/ammatillinenSisallot';
import { opsTyokaluOpetussuunnitelmanLuontiJaTestit } from '../sisallot/opstyokalu';
import { perusteenLuontiJaTestit, perusteenTekstikappale, PERUSTE_SMOKE } from '../sisallot/perusteSisalto';
import { archiveCurriculum, archiveCurriculumOnPage, archiveFoundation, TestData } from '../utils/testUtils';
import {
  checkAuthenticatedAction, checkImage, checkRichText, editableText, imageCaption, imageDescription,
  pasteRichText, reopenAndEditRichText, saveRichText,
} from './richText';

const perusteTextEndpoint = /\/api\/perusteenosat\/\d+\/viite\/\d+\/peruste\/\d+$/;
const ylopsTextEndpoint = /\/api\/opetussuunnitelmat\/\d+\/tekstit\/\d+$/;
const amosaaProviderEndpoint = /\/api\/koulutustoimijat\/(\d+)(?:\/|$)/;
const amosaaTextEndpoint = /\/api\/koulutustoimijat\/[^/]+\/opetussuunnitelmat\/\d+\/tekstit\/\d+$/;
const completedText = (title: string) => `${title} tarkistettu`;

function createTestData(page: Page, koulutustyyppi: string): TestData {
  const id = randomUUID().slice(0, 8);
  const name = `TestAutomation Riippuvuuspäivitys ${id}`;
  return {
    page,
    koulutustyyppi,
    projektiNimi: `${name} peruste`,
    pohjaNimi: `${name} pohja`,
    opsNimi: `${name} suunnitelma`,
    perusteDiaari: `${randomInt(100, 1000)}/${randomInt(100, 1000)}/${randomInt(1000, 10000)}`,
  };
}

async function uploadImage(page: Page) {
  await page.locator('.ep-content').filter({ has: editableText(page) })
    .getByRole('button', { name: 'Lisää kuva', exact: true }).click();
  const modal = page.locator('.imageselector');
  await modal.locator('input[type="file"]').setInputFiles('files/osaamismerkki_ikoni.png');
  await modal.locator('.form-content').filter({ hasText: 'Kuvateksti' })
    .getByRole('textbox').fill(imageCaption);
  await modal.locator('.form-content').filter({ hasText: 'Kuvan vaihtoehtoinen teksti' })
    .getByRole('textbox').fill(imageDescription);

  const response = await checkAuthenticatedAction(
    page,
    response => response.request().method() === 'POST'
      && /\/api\/opetussuunnitelmat\/\d+\/kuvat$/.test(new URL(response.url()).pathname),
    () => modal.getByRole('button', { name: 'Lisää kuva', exact: true }).click(),
  );
  expect(await response.request().headerValue('content-type')).toMatch(/^multipart\/form-data;\s*boundary=/i);
  await expect(modal).toBeHidden();
  await checkImage(editableText(page), imageCaption);
}

test('ePerusteet, YLOPS ja Opintopolku: sisältö säilyy tallennuksessa ja julkaisussa', async ({ page, browser }) => {
  const data = createTestData(page, 'Varhaiskasvatus');
  const curricula: string[] = [];
  let foundation: string | undefined;

  try {
    await test.step('ePerusteet: muotoillun tekstin tallennus ja uudelleenavaus', async () => {
      const title = 'Perusteen sisältö';
      await perusteenLuontiJaTestit(data, async ({ page }) => {
        await perusteenTekstikappale(page);
        await startEditMode(page);
        const editor = editableText(page);
        await editor.press('Control+a');
        await pasteRichText(editor, title);
        await saveRichText(page, perusteTextEndpoint);
        await reopenAndEditRichText(page, editor, title, perusteTextEndpoint);
        await checkRichText(page.locator('.ProseMirror').filter({ hasText: completedText(title) }), completedText(title));
      }, async ({ page }) => {
        const link = page.getByRole('link', { name: 'Avaa määräys picture_as_pdf' });
        const attachment = await page.request.get(new URL((await link.getAttribute('href'))!, page.url()).href);
        expect(attachment.ok()).toBeTruthy();
        expect((await attachment.body()).subarray(0, 4).toString()).toBe('%PDF');
      }, url => { foundation = url; });
    });

    const curriculumPage = await browser.newPage();
    data.page = curriculumPage;
    const title = 'Paikallisen opetussuunnitelman sisältö';
    await opsTyokaluOpetussuunnitelmanLuontiJaTestit(data, async ({ page }) => {
      await test.step('Opintopolku: julkaistu taulukko, lista, linkki ja kuva', async () => {
        const overviewUrl = page.url();
        const chapter = page.locator('.navigation-tree').getByRole('link', { name: PERUSTE_SMOKE.tekstikappaleNimi });
        await chapter.click();
        const content = page.locator('.content .teksti').filter({ hasText: completedText(title) });
        await checkRichText(content, completedText(title));
        await checkImage(content);
        await page.goBack();
        await expect(page).toHaveURL(overviewUrl);
        await page.goForward();
        await checkRichText(content, completedText(title));
      });
    }, url => { curricula.push(url); }, undefined, async ({ page }) => {
      await test.step('YLOPS: paikallinen teksti, kuvan lataus ja tallennus', async () => {
        await page.locator('.navigation').getByRole('link', { name: PERUSTE_SMOKE.tekstikappaleNimi }).click();
        await startEditMode(page);
        const editor = editableText(page);
        await pasteRichText(editor, title);
        await uploadImage(page);
        await saveRichText(page, ylopsTextEndpoint);
        await reopenAndEditRichText(page, editor, title, ylopsTextEndpoint, true);
        await checkRichText(page.locator('.ProseMirror').filter({ hasText: completedText(title) }), completedText(title));
      });
    });
  } finally {
    if (!data.page.isClosed() && data.page !== page) {
      await data.page.context().close();
    }
    for (const url of curricula.reverse()) {
      await archiveCurriculum(browser, url, data.opsNimi!);
    }
    if (foundation) {
      await archiveFoundation(browser, foundation, data.projektiNimi!);
    }
  }
});

test('AMOSAA: paikallisen toteutuksen muotoiltu teksti säilyy tallennuksessa', async ({ page, browser }) => {
  const data = createTestData(page, 'Ammatillinen perustutkinto');
  data.pdfLkm = 3;
  const unexpectedProviderRequests: string[] = [];
  let amosaaContext: BrowserContext | undefined;
  let foundation: string | undefined;
  let implementation: string | undefined;

  try {
    await perusteenLuontiJaTestit(data, ammatillinenPerusteYhdellaTutkinnonOsalla, async () => {},
      url => { foundation = url; });

    amosaaContext = await browser.newContext();
    await amosaaContext.route(url => {
      const provider = url.pathname.match(amosaaProviderEndpoint)?.[1];
      return provider !== undefined && provider !== String(koulutustoimija);
    }, route => {
      unexpectedProviderRequests.push(new URL(route.request().url()).pathname);
      return route.abort();
    });
    const plan = await amosaaContext.newPage();
    data.page = plan;
    const expectedProviderName = process.env.CI ? 'Tampereen kaupunki' : 'Jyväskylän kaupunki';
    await createToteutussuunnitelma(data, expectedProviderName);
    await expect(plan).toHaveURL(url => url.hash.includes(`/koulutustoimija/${koulutustoimija}/toteutussuunnitelma/`));
    await expect(plan.getByRole('link', { name: 'Yleisnäkymä' })).toBeVisible();
    implementation = plan.url();

    await plan.locator('.navigation').getByText('Tutkinnon osat', { exact: true }).click();
    await plan.locator('.navigation').getByText('Testiosa', { exact: true }).click();
    await startEditMode(plan);
    await plan.getByRole('button', { name: 'Lisää toteutus', exact: true }).click();

    const localImplementation = plan.locator('.paikallinentoteutus');
    await localImplementation.getByRole('textbox').first().fill('Paikallinen toteutus');
    const editor = localImplementation.locator('.ProseMirror[contenteditable="true"]').first();
    const title = 'Osaamisen hankkiminen';
    await pasteRichText(editor, title);
    await saveRichText(plan, amosaaTextEndpoint);
    await reopenAndEditRichText(plan, editor, title, amosaaTextEndpoint);
    await checkRichText(localImplementation, completedText(title));
  } finally {
    try {
      if (implementation && amosaaContext) {
        await archiveCurriculumOnPage(await amosaaContext.newPage(), implementation);
      }
    } finally {
      await amosaaContext?.close();
      if (foundation) {
        await archiveFoundation(browser, foundation, data.projektiNimi!);
      }
    }
  }
  expect(unexpectedProviderRequests, `AMOSAA requests must use provider ${koulutustoimija}`).toEqual([]);
});
