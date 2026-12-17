import { expect } from "@playwright/test";
import { TestData } from "../utils/testUtils";
import { login, saveAndCheck, startEditMode, waitForRichTextEditor, waitMedium, waitSmall, PERUSTE_PDF_LINKKI, OPS_PDF_LINKKI, tarkistaPdfSisalto } from "../../utils/commonmethods";
import { DEFAULT_VALUES } from "../../utils/defaultvalues";
import { osaamismerkkiNimi } from "./osaamismerkit";

function vstPerusteTekstit() {
  return [
    'Aktiivinen kansalaisuus',
    '77',
    'opintokokonaisuus kuvaus',
    'opintokokonaisuus tavoitteet',
    'opintokokonaisuus tavoite 1',
    'opintokokonaisuus arvioinnin kriteeri 1',
  ];
}

function vstPaikallisetOpsTekstit(opsNimi: string) {
  return [
    opsNimi,
    'Aktiivinen kansalaisuus',
    ...vstJotpaPaikallisetOpsTekstit(opsNimi),
  ];
}

function vstJotpaPaikallisetOpsTekstit(opsNimi: string) {
  return [
    opsNimi,
    'paikallinen opintokokonaisuus',
    '88 op',
    'opintokokonaisuus kuvaus',
    'opintokokonaisuus tavoitteet',
    'tavoitteiden kuvaus teksti',
    'opintokokonaisuus tavoite 1',
    'keskeinen sisältö teksti',
    'arvioinnin kuvaus teksti',
    'opintokokonaisuus arvioinnin kriteeri 1',
    'osaamismerkkikappale teksti',
  ];
}

export async function vstPerusteSisallot(testData: TestData) {
  let page = testData.page;
  let url = testData.url;

  await page.goto(url!);
  await page.locator('button').filter({ hasText: 'Uusi opintokokonaisuus' }).first().click();
  await page.locator('button').filter({ hasText: 'Lisää opintokokonaisuus' }).click();
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
  await startEditMode(page);
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await waitSmall(page);
  await page.getByText('Aktiivinen kansalaisuus').click();
  await waitSmall(page);
  await page.locator('.ep-form-group').filter({ hasText: 'Minimilaajuus' }).getByRole('textbox').fill('77');
  await page.locator('.ProseMirror').nth(0).fill('opintokokonaisuus kuvaus');
  await page.locator('.ep-form-group').filter({ hasText: 'Tavoitteiden otsikko' }).getByRole('textbox').fill('opintokokonaisuus tavoitteet');
  await page.locator('button').filter({ hasText: 'Lisää tavoite' }).click();
  await page.getByRole('textbox').last().fill('opintokokonaisuus tavoite 1');
  await page.locator('button').filter({ hasText: 'Lisää arvioinnin kriteeri' }).click();
  await page.getByRole('textbox').last().fill('opintokokonaisuus arvioinnin kriteeri 1');

  await saveAndCheck(page);
}

export async function vstPerusteJulkisetTarkistukset(testData: TestData) {
  let page = testData.page;
  let projektiNimi = testData.projektiNimi!;

  await page.goto(DEFAULT_VALUES.julkinenKoosteUrlUrl + 'vapaasivistystyo');
  await expect(page.locator('body')).toContainText(projektiNimi);
  await page.getByRole('link', { name: projektiNimi }).click();
  await waitMedium(page);
  await expect(page.locator('h1')).toContainText(projektiNimi);

  await tarkistaPdfSisalto(page.getByRole('link', { name: PERUSTE_PDF_LINKKI }), [
    projektiNimi,
    ...vstPerusteTekstit(),
  ]);

  await expect(page.locator('.navigation-tree')).toContainText('Aktiivinen kansalaisuus');
  await page.locator('.navigation-tree').getByText('Aktiivinen kansalaisuus').click();
  await expect(page.locator('.content')).toContainText('77');
  await expect(page.locator('.content')).toContainText('opintokokonaisuus kuvaus');
  await expect(page.locator('.content')).toContainText('opintokokonaisuus tavoitteet');
  await expect(page.locator('.content')).toContainText('opintokokonaisuus tavoite 1');
  await expect(page.locator('.content')).toContainText('opintokokonaisuus arvioinnin kriteeri 1');
}

export async function createVstOpetussuunnitelma(testData: TestData) {
  let page = testData.page;
  await login(page, DEFAULT_VALUES.loginVapaasivistystyo);
  await waitMedium(page);
  await page.goto(DEFAULT_VALUES.vstOpsUrl);
  await page.getByText('Luo uusi').click();

  await page.getByText('Perusteprojektia', { exact: true }).click();
  await page.locator('.multiselect').nth(1).click();
  await expect(page.locator('.multiselect').nth(1)).toContainText(testData.projektiNimi!);
  await page.getByText(testData.projektiNimi!).click();

  await page.getByRole('textbox').last().fill(testData.opsNimi!);
  await page.locator('button').filter({ hasText: 'Luo opetussuunnitelma' }).click();
}

export async function vstOpetussuunnitelmaSisallot(testData: TestData) {
  let page = testData.page;

  await page.locator('button').filter({ hasText: 'Uusi opintokokonaisuus' }).first().click();
  await page.locator('.p-dialog-content').getByRole('textbox').first().fill('paikallinen opintokokonaisuus');
  await page.locator('button').filter({ hasText: 'Lisää opintokokonaisuus' }).click();
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
  await startEditMode(page);

  await page.locator('.ep-form-group').filter({ hasText: 'laajuus' }).getByRole('textbox').first().fill('88');
  await page.getByText('Valitse laajuusyksikkö').click();
  await page.getByText('opintopistettä' ).click();

  await page.locator('.ProseMirror').nth(0).fill('opintokokonaisuus kuvaus');
  await page.locator('.ep-form-group').filter({ hasText: 'Tavoitteiden otsikko' }).getByRole('textbox').fill('opintokokonaisuus tavoitteet');
  await page.locator('.ProseMirror').nth(1).fill('tavoitteiden kuvaus teksti');

  await page.locator('button').filter({ hasText: 'Lisää tavoite' }).click();
  await expect(page.locator('.p-dialog-content')).toBeVisible();
  await expect(page.locator('.p-dialog-footer').locator('button').filter({ hasText: 'Sulje haku ja lisää uusi tavoite' })).toBeVisible();
  await page.locator('.p-dialog-footer').locator('button').filter({ hasText: 'Sulje haku ja lisää uusi tavoite' }).click();
  await expect(page.locator('.p-dialog-content')).not.toBeVisible();
  await page.getByRole('textbox').last().fill('opintokokonaisuus tavoite 1');

  await page.locator('.ProseMirror').nth(2).fill('keskeinen sisältö teksti');
  await page.locator('.ProseMirror').nth(3).fill('arvioinnin kuvaus teksti');

  await page.locator('button').filter({ hasText: 'Lisää arvioinnin kriteeri' }).click();
  await page.getByRole('textbox').last().fill('opintokokonaisuus arvioinnin kriteeri 1');

  await page.locator('button').filter({ hasText: 'Lisää osaamismerkkikappale' }).click();
  const editor = page.locator('.ep-form-group').filter({ hasText: 'Osaamismerkkien suorittaminen' })
    .locator('.ProseMirror');
  await waitForRichTextEditor(editor);
  await editor.fill('osaamismerkkikappale teksti');

  await page.locator('button').filter({ hasText: 'Lisää osaamismerkkejä' }).click();
  await waitSmall(page);
  await page.locator('.p-dialog-content .filter input').fill(osaamismerkkiNimi);
  await expect(page.locator('.p-dialog-content table')).toContainText(osaamismerkkiNimi);
  await page.locator('.p-dialog-content table tr td').first().click();
  await page.locator('.p-dialog-footer').locator('button').filter({ hasText: 'Lisää valitut' }).click();
  await waitSmall(page);

  await saveAndCheck(page);
}

export async function vstOpetussuunnitelmaJulkinenTarkistukset(testData: TestData) {
  let page = testData.page;
  let opsNimi = testData.opsNimi;

  await page.goto(DEFAULT_VALUES.julkinenVstKoosteUrlUrl);
  await waitMedium(page);

  await page.getByLabel('Hae opetussuunnitelmaa', { exact: true }).fill(opsNimi);
  await expect(page.locator('.opetussuunnitelma-container')).toContainText(opsNimi);
  await page.getByRole('link', { name: opsNimi }).click();
  await expect(page.locator('h1')).toContainText(opsNimi);

  await tarkistaPdfSisalto(page.getByRole('link', { name: OPS_PDF_LINKKI }), vstPaikallisetOpsTekstit(opsNimi));

  await expect(page.locator('.navigation-tree')).toContainText('Aktiivinen kansalaisuus');
  await page.locator('.navigation-tree').getByText('Aktiivinen kansalaisuus').click();
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus kuvaus');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoitteet');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoite 1');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus arvioinnin kriteeri 1');

  await expect(page.locator('.navigation-tree')).toContainText('paikallinen opintokokonaisuus');
  await page.locator('.navigation-tree').getByText('paikallinen opintokokonaisuus').click();
  await expect(page.locator('.content').last()).toContainText('88 op');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus kuvaus');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoitteet');
  await expect(page.locator('.content').last()).toContainText('tavoitteiden kuvaus teksti');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoite 1');
  await expect(page.locator('.content').last()).toContainText('keskeinen sisältö teksti');
  await expect(page.locator('.content').last()).toContainText('arvioinnin kuvaus teksti');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus arvioinnin kriteeri 1');
  await expect(page.locator('.content').last()).toContainText('osaamismerkkikappale teksti');
  await expect(page.locator('.content').last().locator('a[href*="osaamismerkit"]')).toBeVisible();
}

export async function createJotpaOpetussuunnitelma(testData: TestData) {
  let page = testData.page;
  await login(page, DEFAULT_VALUES.loginVapaasivistystyo);
  await waitMedium(page);
  await page.goto(DEFAULT_VALUES.vstOpsUrl);
  await page.getByText('Luo uusi').click();

  await page.getByText('Luo uusi ilman pohjaa', { exact: true }).click();
  await page.getByText('Koulutus on JOTPA-rahoitteinen', { exact: true }).click();
  await page.locator('.ep-radio').last().getByText('Ei', { exact: true }).click();

  await page.getByRole('textbox').last().fill(testData.opsNimi);
  await page.locator('button').filter({ hasText: 'Luo opetussuunnitelma' }).click();
}

export async function jotpaOpetussuunnitelmaJulkinenTarkistukset(testData: TestData) {
  let page = testData.page;
  let opsNimi = testData.opsNimi;

  await page.goto(DEFAULT_VALUES.julkinenJotpaKoosteUrlUrl);
  await waitMedium(page);

  await page.getByLabel('Hae opetussuunnitelmaa', { exact: true }).fill(opsNimi);
  await expect(page.locator('.opetussuunnitelma-container')).toContainText(opsNimi);
  await page.getByRole('link', { name: opsNimi }).click();
  await expect(page.locator('h1')).toContainText(opsNimi);

  await tarkistaPdfSisalto(page.getByRole('link', { name: OPS_PDF_LINKKI }), vstJotpaPaikallisetOpsTekstit(opsNimi!));

  await expect(page.locator('.navigation-tree')).toContainText('paikallinen opintokokonaisuus');
  await page.locator('.navigation-tree').getByText('paikallinen opintokokonaisuus').click();
  await expect(page.locator('.content').last()).toContainText('88 op');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus kuvaus');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoitteet');
  await expect(page.locator('.content').last()).toContainText('tavoitteiden kuvaus teksti');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus tavoite 1');
  await expect(page.locator('.content').last()).toContainText('keskeinen sisältö teksti');
  await expect(page.locator('.content').last()).toContainText('arvioinnin kuvaus teksti');
  await expect(page.locator('.content').last()).toContainText('opintokokonaisuus arvioinnin kriteeri 1');
  await expect(page.locator('.content').last()).toContainText('osaamismerkkikappale teksti');
  await expect(page.locator('.content').last().locator('a[href*="osaamismerkit"]')).not.toBeEmpty();
}
