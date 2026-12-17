import { expect, Locator } from "@playwright/test";
import { TestData } from "../utils/testUtils";
import { luePdfTeksti, saveAndCheck, startEditMode, waitForRichTextEditor, waitMedium, waitSmall, PERUSTE_PDF_LINKKI, tarkistaPdfSisalto, TOTS_PDF_LINKKI } from "../../utils/commonmethods";
import { DEFAULT_VALUES } from "../../utils/defaultvalues";

const TELMA_PERUSTE_TEKSTIT = [
  'Digiosaaminen',
  'laaja-alaisen osaamisen kuvaus',
  'Jatkosuunnittelutaidot',
  '0 - 30 osp',
  'koulutuksen osan kuvaus',
  'Ensimmäinen tavoiteryhmä',
  'koulutuksen osa tavoite 1',
  'Toinen tavoiteryhmä',
  'koulutuksen osa tavoite 2',
  'keskeisen sisällön kuvaus',
  'osaamisen arvioinnin kuvaus',
];

const TAVOITERYHMIEN_JARJESTYS = ['Osaamistavoitteet', 'Opiskelija', 'Ensimmäinen tavoiteryhmä', 'koulutuksen osa tavoite 1', 'Toinen tavoiteryhmä', 'koulutuksen osa tavoite 2'];

async function tarkistaTavoiteryhmat(sisalto: Locator) {
  const otsikko = sisalto.getByRole('heading', { name: 'Osaamistavoitteet', exact: true });
  const opiskelija = sisalto.getByText('Opiskelija', { exact: true });
  await expect(otsikko).toHaveCount(1);
  await expect(opiskelija).toHaveCount(1);
  const ensimmainen = sisalto.getByRole('heading', { name: 'Ensimmäinen tavoiteryhmä', exact: true }).locator('..');
  const toinen = sisalto.getByRole('heading', { name: 'Toinen tavoiteryhmä', exact: true }).locator('..');
  await expect(ensimmainen).toContainText('koulutuksen osa tavoite 1');
  await expect(ensimmainen).not.toContainText('koulutuksen osa tavoite 2');
  await expect(toinen).toContainText('koulutuksen osa tavoite 2');
  await expect(toinen).not.toContainText('koulutuksen osa tavoite 1');
  const sisallonTeksti = await sisalto.innerText();
  let edellinen = -1;
  for (const osa of TAVOITERYHMIEN_JARJESTYS) {
    const sijainti = sisallonTeksti.indexOf(osa, edellinen + 1);
    expect(sijainti, `${osa} puuttuu tai on väärässä järjestyksessä`).toBeGreaterThan(edellinen);
    edellinen = sijainti;
  }
}

async function tarkistaPdfTavoiteryhmat(linkki: Locator) {
  const teksti = await luePdfTeksti(linkki);
  let edellinen = -1;
  const ensimmainenRyhma = teksti.indexOf('Ensimmäinen tavoiteryhmä');
  const otsikko = teksti.lastIndexOf('Osaamistavoitteet', ensimmainenRyhma);
  expect(otsikko).toBeGreaterThanOrEqual(0);
  for (const osa of TAVOITERYHMIEN_JARJESTYS) {
    const sijainti = teksti.indexOf(osa, Math.max(otsikko, edellinen + 1));
    expect(sijainti, `${osa} puuttuu tai on väärässä järjestyksessä PDF:ssä`).toBeGreaterThan(edellinen);
    edellinen = sijainti;
  }
  const tavoiteosio = teksti.slice(otsikko, edellinen);
  expect(tavoiteosio.match(/Osaamistavoitteet/g)).toHaveLength(1);
  expect(tavoiteosio.match(/Opiskelija/g)).toHaveLength(1);
}

export async function telmaValmentavaPerusteSisallot(testData: TestData) {
  let page = testData.page;
  let url = testData.url;

  await page.goto(url!);
  await page.locator('button').filter({ hasText: 'Uusi laaja-alainen osaaminen' }).first().click();
  await page.locator('button').filter({ hasText: 'Lisää laaja-alainen osaaminen' }).click();
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
  await startEditMode(page);
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await waitSmall(page);
  await page.getByText('Digiosaaminen').click();
  await waitSmall(page);
  await page.locator('.ProseMirror').nth(0).fill('laaja-alaisen osaamisen kuvaus');

  await saveAndCheck(page);

  await page.goto(url!);
  await page.locator('button').filter({ hasText: 'Uusi koulutuksen osa' }).first().click();
  await page.locator('button').filter({ hasText: 'Lisää koulutuksen osa' }).click();
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
  await startEditMode(page);

  await page.getByText('Telma', { exact: true }).click();

  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await waitSmall(page);
  await page.getByText('Jatkosuunnittelutaidot', { exact: true }).click();
  await waitSmall(page);

  await page.locator('.ep-form-group').filter({ hasText: 'Laajuus' }).getByRole('textbox').first().fill('0');
  await page.locator('.ep-form-group').filter({ hasText: 'Laajuus' }).getByRole('textbox').last().fill('30');

  await page.getByText('Yhteinen', { exact: true}).click();

  await page.locator('.ProseMirror').nth(0).fill('koulutuksen osan kuvaus');

  await page.getByRole('radio', { name: 'Lista väliotsikoilla' }).check();
  for (const [otsikko, tavoite] of [
    ['Ensimmäinen tavoiteryhmä', 'koulutuksen osa tavoite 1'],
    ['Toinen tavoiteryhmä', 'koulutuksen osa tavoite 2'],
  ]) {
    await page.getByRole('button', { name: 'Lisää väliotsikko' }).click();
    await page.getByRole('textbox', { name: 'Väliotsikko' }).last().fill(otsikko);
    await page.getByRole('button', { name: 'Lisää tavoite', exact: true }).click();
    await page.getByRole('textbox', { name: 'Tavoite', exact: true }).last().fill(tavoite);
  }

  await page.locator('.ProseMirror').nth(1).fill('laaja-alaisen osaamisen kuvaus');
  await page.locator('.ProseMirror').nth(2).fill('keskeisen sisällön kuvaus');
  await page.locator('.ProseMirror').nth(3).fill('osaamisen arvioinnin kuvaus');

  await saveAndCheck(page);
  const laajuus = page.locator('.editointi-container .ep-form-group').filter({ hasText: 'Laajuus' });
  await expect(laajuus).toContainText(/(?<!\d)0\s*-\s*30\s*osaamispistettä/);
  await expect(page.locator('.editointi-container')).toContainText('Telma');
  await expect(page.locator('.editointi-container')).toContainText('Ensimmäinen tavoiteryhmä');
  await expect(page.locator('.editointi-container')).toContainText('Toinen tavoiteryhmä');
  await page.reload();
  await expect(page.locator('.editointi-container')).toContainText('koulutuksen osa tavoite 1');
  await expect(page.locator('.editointi-container')).toContainText('koulutuksen osa tavoite 2');
  await tarkistaTavoiteryhmat(page.locator('.editointi-container'));

  await page.goto(url!);
  await page.getByRole('button', { name: 'Uusi koulutuksen osa' }).first().click();
  await page.getByRole('button', { name: 'Lisää koulutuksen osa' }).click();
  await startEditMode(page);
  await page.getByText('Telma', { exact: true }).click();
  await page.getByRole('button', { name: 'Hae koodistosta' }).click();
  await page.getByText('Opiskelu ja oppiminen', { exact: true }).click();
  await page.locator('.ep-form-group').filter({ hasText: 'Laajuus' }).getByRole('textbox').first().fill('0');
  await page.locator('.ep-form-group').filter({ hasText: 'Laajuus' }).getByRole('textbox').last().fill('10');
  await page.getByText('Valinnainen', { exact: true }).click();
  await saveAndCheck(page);
  await expect(page.locator('.editointi-container').getByRole('heading', { name: 'Laaja-alainen osaaminen', exact: true })).toHaveCount(0);
}

export async function telmaValmentavaPerusteJulkisetTarkistukset(testData: TestData) {
  let page = testData.page;
  let projektiNimi = testData.projektiNimi!;

  await page.goto(DEFAULT_VALUES.julkinenKoosteUrlUrl + 'tutkintoonvalmentava');
  await expect(page.locator('body')).toContainText(projektiNimi);
  await page.getByRole('link', { name: projektiNimi }).click();
  await waitMedium(page);
  await expect(page.locator('h1')).toContainText(projektiNimi);

  await tarkistaPdfSisalto(page.getByRole('link', { name: PERUSTE_PDF_LINKKI }), [
    projektiNimi,
    ...TELMA_PERUSTE_TEKSTIT,
  ]);
  await tarkistaPdfTavoiteryhmat(page.getByRole('link', { name: PERUSTE_PDF_LINKKI }));

  await expect(page.locator('.navigation-tree')).toContainText('Digiosaaminen');
  await page.locator('.navigation-tree').getByText('Digiosaaminen').click();
  await expect(page.locator('.content')).toContainText('laaja-alaisen osaamisen kuvaus');

  await expect(page.locator('.navigation-tree')).toContainText('Jatkosuunnittelutaidot');
  await page.locator('.navigation-tree').getByText('Jatkosuunnittelutaidot').click();
  await expect(page.locator('.content')).toContainText('0 - 30 osaamispistettä');
  await expect(page.locator('.content')).toContainText('Osaamistavoitteet');
  await expect(page.locator('.content')).toContainText('koulutuksen osan kuvaus');
  await expect(page.locator('.content')).toContainText('koulutuksen osa tavoite 1');
  await expect(page.locator('.content')).toContainText('Ensimmäinen tavoiteryhmä');
  await expect(page.locator('.content')).toContainText('Toinen tavoiteryhmä');
  await expect(page.locator('.content')).toContainText('koulutuksen osa tavoite 2');
  await expect(page.locator('.content')).toContainText('laaja-alaisen osaamisen kuvaus');
  await expect(page.locator('.content')).toContainText('keskeisen sisällön kuvaus');
  await expect(page.locator('.content')).toContainText('osaamisen arvioinnin kuvaus');
  await tarkistaTavoiteryhmat(page.locator('.content'));

  await page.locator('.navigation-tree').getByText('Opiskelu ja oppiminen').click();
  await expect(page.locator('.content')).toContainText('0 - 10 osaamispistettä');
  await expect(page.locator('.content').getByRole('heading', { name: 'Laaja-alainen osaaminen', exact: true })).toHaveCount(0);
}

export async function telmaValmentavaOpetussuunnitelmaSisallot(testData: TestData) {
  let page = testData.page;

  await expect(page.locator('.navigation')).toContainText('Digiosaaminen');
  await page.locator('.navigation').getByText('Digiosaaminen').click();
  await startEditMode(page);
  
  await expect(page.locator('.editointikontrolli .ProseMirror').first()).toContainText('laaja-alaisen osaamisen kuvaus');
  await page.locator('.editointikontrolli .ProseMirror').last().fill('laaja-alaisen osaamisen kuvaus paikallinen tarkennus');

  await saveAndCheck(page);

  await expect(page.locator('.navigation')).toContainText('Koulutuksen osat');
  await page.locator('.navigation').getByText('Koulutuksen osat').click();
  await expect(page.locator('.navigation')).toContainText('Jatkosuunnittelutaidot');
  await page.locator('.navigation').getByText('Jatkosuunnittelutaidot').click();
  await expect(page.locator('.editointikontrolli')).toContainText('0 - 30 osaamispistettä');
  await expect(page.locator('.editointikontrolli')).toContainText('Osaamistavoitteet');
  await expect(page.locator('.editointikontrolli')).toContainText('koulutuksen osan kuvaus');
  await expect(page.locator('.editointikontrolli')).toContainText('koulutuksen osa tavoite 1');
  await expect(page.locator('.editointikontrolli')).toContainText('Ensimmäinen tavoiteryhmä');
  await expect(page.locator('.editointikontrolli')).toContainText('Toinen tavoiteryhmä');
  await expect(page.locator('.editointikontrolli')).toContainText('koulutuksen osa tavoite 2');
  await expect(page.locator('.editointikontrolli')).toContainText('laaja-alaisen osaamisen kuvaus');
  await expect(page.locator('.editointikontrolli')).toContainText('keskeisen sisällön kuvaus');
  await expect(page.locator('.editointikontrolli')).toContainText('osaamisen arvioinnin kuvaus');
  await tarkistaTavoiteryhmat(page.locator('.editointikontrolli'));

  await startEditMode(page);
  await page.locator('.editointikontrolli .ep-content .is-editable .ProseMirror').nth(0).fill('tavoitteen paikallinen tarkennus');

  await page.locator('.ep-dropdown').filter({ hasText: 'Lisää laaja-alaisen osaamisen kuvaus' }).click();
  await page.getByText('Monilukutaito').click();
  const editor = page.locator('.editointikontrolli .ep-content .is-editable .ProseMirror').nth(1);
  await waitForRichTextEditor(editor);
  await editor.fill('monilukutaito paikallinen tarkennus');
  await page.locator('.editointikontrolli .ep-content .is-editable .ProseMirror').nth(2).fill('keskeisen sisällön paikallinen tarkennus');
  await page.locator('.editointikontrolli .ep-content .is-editable .ProseMirror').nth(3).fill('arvioinninen paikallinen tarkennus');

  await page.locator('button').filter({ hasText: 'Lisää koulutuksen järjestäjä' }).click();
  await page.locator('button').filter({ hasText: 'Hae organisaatio' }).click();
  await expect(page.locator('.ep-modal')).toContainText('Valitse koulutuksen järjestäjä');
  await page.getByText('Aalto-korkeakoulusäätiö sr').click();
  await page.locator('.ep-koulutuksen-jarjestaja-select .ep-form-group').nth(1).getByRole('textbox').fill('www.google.com');
  await page.locator('.ep-koulutuksen-jarjestaja-select .ProseMirror').last().fill('käytännön toteutus paikallinen tarkennus');

  await saveAndCheck(page);
}

export async function telmaValmentavaOpetussuunnitelmaJulkinenTarkistukset(testData: TestData) {
  let page = testData.page;
  let opsNimi = testData.opsNimi!;

  await page.goto(DEFAULT_VALUES.julkinenTuvaKoosteUrlUrl);
  await waitMedium(page);

  await page.getByLabel('Hae opetussuunnitelmaa', { exact: true }).fill(opsNimi);
  await expect(page.locator('.opetussuunnitelma-container')).toContainText(opsNimi);
  await page.getByRole('link', { name: opsNimi }).click();
  await expect(page.locator('h1')).toContainText(opsNimi);

  await tarkistaPdfSisalto(page.getByRole('link', { name: TOTS_PDF_LINKKI }), [
    opsNimi,
    ...TELMA_PERUSTE_TEKSTIT,
    'laaja-alaisen osaamisen kuvaus paikallinen tarkennus',
    'Koulutuksen osat',
    'tavoitteen paikallinen tarkennus',
    'Monilukutaito',
    'monilukutaito paikallinen tarkennus',
    'arvioinninen paikallinen tarkennus',
    'Aalto-korkeakoulusäätiö sr',
    'www.google.com',
    'käytännön toteutus paikallinen tarkennus',
  ]);
  await tarkistaPdfTavoiteryhmat(page.getByRole('link', { name: TOTS_PDF_LINKKI }));

  await expect(page.locator('.navigation-tree')).toContainText('Digiosaaminen');
  await page.locator('.navigation-tree').getByText('Digiosaaminen').click();
  await expect(page.locator('.content').last()).toContainText('laaja-alaisen osaamisen kuvaus');
  await expect(page.locator('.content').last()).toContainText('laaja-alaisen osaamisen kuvaus paikallinen tarkennus');

  await expect(page.locator('.navigation-tree')).toContainText('Koulutuksen osat');
  await page.locator('.navigation-tree').getByText('Koulutuksen osat').click();
  await expect(page.locator('.navigation-tree')).toContainText('Jatkosuunnittelutaidot');
  await page.locator('.navigation-tree').getByText('Jatkosuunnittelutaidot').click();
  await expect(page.locator('.content').last()).toContainText('0 - 30 osaamispistettä');
  await expect(page.locator('.content').last()).toContainText('Osaamistavoitteet');
  await expect(page.locator('.content').last()).toContainText('koulutuksen osan kuvaus');
  await expect(page.locator('.content').last()).toContainText('koulutuksen osa tavoite 1');
  await expect(page.locator('.content').last()).toContainText('Ensimmäinen tavoiteryhmä');
  await expect(page.locator('.content').last()).toContainText('Toinen tavoiteryhmä');
  await expect(page.locator('.content').last()).toContainText('koulutuksen osa tavoite 2');
  await expect(page.locator('.content').last()).toContainText('tavoitteen paikallinen tarkennus');
  await expect(page.locator('.content').last()).toContainText('Monilukutaito');
  await expect(page.locator('.content').last()).toContainText('monilukutaito paikallinen tarkennus');
  await expect(page.locator('.content').last()).toContainText('keskeisen sisällön kuvaus');
  await expect(page.locator('.content').last()).toContainText('osaamisen arvioinnin kuvaus');
  await expect(page.locator('.content').last()).toContainText('arvioinninen paikallinen tarkennus');
  await expect(page.locator('.content').last()).toContainText('Aalto-korkeakoulusäätiö sr');
  await expect(page.locator('.content').last()).toContainText('www.google.com');
  await expect(page.locator('.content').last()).toContainText('käytännön toteutus paikallinen tarkennus');
  await tarkistaTavoiteryhmat(page.locator('.content').last());

}
