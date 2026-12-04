import { expect, Page, test } from "@playwright/test";
import { saveAndCheck, startEditMode, waitMedium, waitSmall, PERUSTE_PDF_LINKKI, OPS_PDF_LINKKI, tarkistaPdfSisalto } from "../../utils/commonmethods";
import { DEFAULT_VALUES } from "../../utils/defaultvalues";
import { yleissivistavatJulkinenTarkistukset } from "./yleissivistavat";
import { TestData } from "../utils/testUtils";
import { perusteenTekstikappale, PERUSTE_SMOKE } from "./perusteSisalto";
import { checkImage, checkRichText, completedRichText, editableText, imageCaption, imageDescription, pasteRichText, reopenAndEditRichText } from "../utils/richText";

const paikallisenTekstinAlku = 'Paikallisen opetussuunnitelman sisältö';

const oppiaineet = [
  {nimi: 'Historia', moduuliNimi: 'Antiikin elämää', oppimaaraNimi: 'Biologia'},
  {nimi: 'Fysiikka', moduuliNimi: 'Analyysi ja jatkuva jakauma', oppimaaraNimi: 'Elämänkatsomustieto'},
  {nimi: 'Filosofia', moduuliNimi: 'Aktiivinen elämä', oppimaaraNimi: 'Juutalainen uskonto'}
];

const laot = [
  {nimi: 'Hyvinvointiosaaminen'},
  {nimi: 'Yhteiskunnallinen osaaminen'},
];

function lukioPerusteTekstit() {
  return [
    ...oppiaineet.flatMap((oppiaine) => [
      oppiaine.nimi,
      oppiaine.oppimaaraNimi,
      oppiaine.nimi + ' tehtava',
      oppiaine.nimi + ' lao',
      oppiaine.nimi + ' tavoite',
      oppiaine.nimi + ' tavoitealue',
      oppiaine.nimi + ' osaamisen arviointi',
      oppiaine.moduuliNimi,
    ]),
    '4 op',
  ];
}

const vainPerusteenTekstit = [
  'Pakolliset moduulit',
];

export async function lukioSisallot(testData: TestData) {
  let page = testData.page;
  let url = testData.url;

  await perusteenTekstikappale(testData.page);

  for (const oppiaine of oppiaineet) {
    await page.goto(url + 'lukio/oppiaineet');
    await lisaaOppiaine(page, oppiaine.nimi, oppiaine.moduuliNimi, oppiaine.oppimaaraNimi);
  }

  for(const lao of laot) {
    await page.goto(url + 'lukio/laajaalaisetosaamiset');
    await lisaaLaajaAlainenOsaaminen(page, lao.nimi, laot.indexOf(lao));
  }
}

async function lisaaLaajaAlainenOsaaminen(page: Page, nimi: string, index: number) {
  await startEditMode(page);
  await page.locator('button').filter({ hasText: 'Uusi laaja-alainen' }).click();
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).nth(index).click();
  await expect(page.locator('.p-dialog-content')).toContainText('Hyvinvointiosaaminen');
  await page.locator('.p-dialog-content').getByText(nimi).click();
  await page.locator('.ProseMirror').nth(index).fill(nimi + ' kuvaus');

  await page.locator('button').filter({ hasText: 'Tallenna' }).click();
  await expect(page.locator('.notification')).toContainText('Tallennus onnistui');
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
}

async function lisaaOppiaine(page: Page, nimi: string, moduuliNimi: string, oppimaaraNimi: string) {
  await page.locator('button').filter({ hasText: 'Uusi oppiaine' }).click();
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await expect(page.locator('.p-dialog-content')).toContainText(nimi);
  await page.locator('.p-dialog-content').getByText(nimi).click();
  await page.locator('.ProseMirror').nth(0).fill(nimi + ' tehtava');
  await page.locator('.ProseMirror').nth(1).fill(nimi + ' lao');
  await page.locator('.ProseMirror').nth(2).fill(nimi + ' tavoite');
  await page.locator('.ProseMirror').nth(3).fill(nimi + ' osaamisen arviointi');
  await page.locator('.ProseMirror').nth(4).fill(nimi + ' pakollinen moduuli');
  await page.locator('.ProseMirror').nth(5).fill(nimi + ' valinnainen moduuli');
  await page.locator('button').filter({ hasText: 'Lisää tavoitealue', }).click();
  await page.locator('button').filter({ hasText: 'Lisää tavoite', hasNotText: 'tavoitealue' }).click();
  await page.locator('.tavoitealue').nth(0).getByRole('textbox').nth(0).fill(nimi + ' tavoitealue');
  await page.locator('.tavoitealue').nth(0).getByRole('textbox').nth(1).fill(nimi + ' kohde');
  await page.locator('.tavoitealue').nth(0).getByRole('textbox').nth(2).fill(nimi + ' tavoite');

  await page.locator('button').filter({ hasText: 'Tallenna' }).click();
  await expect(page.locator('.notification')).toContainText('Tallennus onnistui');
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');

  await page.locator('button').filter({ hasText: 'Uusi oppimäärä' }).click();
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await expect(page.locator('.p-dialog-content')).toContainText(oppimaaraNimi);
  await page.locator('.p-dialog-content').getByText(oppimaaraNimi).click();

  await page.locator('button').filter({ hasText: 'Tallenna' }).click();
  await expect(page.locator('.notification')).toContainText('Tallennus onnistui');
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');

  await page.locator('button').filter({ hasText: 'Lisää pakollinen moduuli' }).click();
  await page.locator('button').filter({ hasText: 'Hae koodistosta' }).click();
  await expect(page.locator('.p-dialog-content')).toContainText(moduuliNimi);
  await page.locator('.p-dialog-content').getByText(moduuliNimi).click();
  await page.getByText('Pakollinen').check();
  await page.locator('.ep-form-group').filter({ hasText: 'Laajuus' }).getByRole('textbox').fill('4');
  await page.locator('.ProseMirror').nth(0).fill(moduuliNimi + ' kuvaus');

  await page.locator('button').filter({ hasText: 'Tallenna' }).click();
  await expect(page.locator('.notification')).toContainText('Tallennus onnistui');
  await expect(page.locator('.editointi-container')).toContainText('Muokkaa');
}

export async function lukioJulkinenTarkistukset(testData: TestData) {
  let page = testData.page;
  await yleissivistavatJulkinenTarkistukset(testData)

  await page.locator('.navigation-tree').getByText('Laaja-alaisen osaamisen osa-alueet').click();
  for (const lao of laot) {
    await expect(page.locator('.navigation-tree')).toContainText(lao.nimi);
    await expect(page.locator('.laaja-alaiset')).toContainText(lao.nimi + ' kuvaus');
  };

  await page.locator('.navigation-tree').getByText('Oppiaineet').click();
  for (const oppiaine of oppiaineet) {
    await page.locator('.navigation-tree').getByText(oppiaine.nimi).click();
    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.nimi);
    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.oppimaaraNimi);
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tehtava');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' lao');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoite');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoitealue');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' osaamisen arviointi');

    await page.locator('.navigation-tree').getByText(oppiaine.oppimaaraNimi).click();
    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.moduuliNimi);
    await expect(page.locator('.content')).toContainText(oppiaine.moduuliNimi);
    await expect(page.locator('.content')).toContainText('4 op');
    await page.locator('.content').locator('a').filter({ hasText: oppiaine.moduuliNimi }).last().click();
    await expect(page.locator('.content')).toContainText('Pakollinen');
    await expect(page.locator('.content')).toContainText('4 op');
  }

  await tarkistaPdfSisalto(page.getByRole('link', { name: PERUSTE_PDF_LINKKI }), 
    [...lukioPerusteTekstit(), ...vainPerusteenTekstit]);
}

export async function lukioOpsLuonti(testData: TestData) {
  let page = testData.page;
}

export async function lukioOpsSisallot(testData: TestData) {
  let page = testData.page;

  await test.step('YLOPS: paikallinen teksti, kuvan lataus ja tallennus', async () => {
    await page.locator('.navigation').getByRole('link', { name: PERUSTE_SMOKE.tekstikappaleNimi }).click();
    await startEditMode(page);
    const editor = editableText(page);
    await pasteRichText(editor, paikallisenTekstinAlku);
    await lisaaKuvaPaikalliseenTekstiin(page);
    await saveAndCheck(page);
    await reopenAndEditRichText(page, editor, paikallisenTekstinAlku, true);
    const savedTitle = completedRichText(paikallisenTekstinAlku);
    await checkRichText(page.locator('.ProseMirror').filter({ hasText: savedTitle }), savedTitle);
  });

  for (const oppiaine of oppiaineet) {
    await page.getByRole('link', { name: 'Yleisnäkymä' }).click();
    await page.reload();
    await page.getByRole('link', { name: 'Oppiaineet' }).click();
    await page.locator('.navigation').getByRole('link', { name: oppiaine.nimi }).click();
    await waitSmall(page);
    await expect(page.locator('.navigation')).toContainText(oppiaine.nimi);
    await expect(page.locator('.navigation')).toContainText(oppiaine.oppimaaraNimi);
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tehtava');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' lao');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoite');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoitealue');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' osaamisen arviointi');
    await expect(page.locator('.content')).toContainText(oppiaine.oppimaaraNimi);

    await page.locator('.navigation').getByRole('link', { name: oppiaine.oppimaaraNimi }).click();
    await page.locator('.content').locator('button').filter({ hasText: 'Uusi opintojakso' }).click();
    await expect(page.locator('.editointikontrolli')).toContainText('Peruuta');
    await expect(page.locator('.editointikontrolli')).toContainText('Tallenna');
    await page.locator('.content').getByRole('textbox').nth(0).fill(oppiaine.oppimaaraNimi + ' opintojakso');
    await page.locator('.content').getByRole('textbox').nth(1).fill('opintojakso_' + oppiaineet.indexOf(oppiaine));
    await page.locator('.moduuli').locator('.moduulibox').filter({ hasText: oppiaine.moduuliNimi }).click();

    await page.mouse.wheel(0, -1080);
    await page.locator('button').filter({ hasText: 'Tallenna' }).click();
    await expect(page.locator('.editointikontrolli')).toContainText('Muokkaa');
  }
}

async function lisaaKuvaPaikalliseenTekstiin(page: Page) {
  const editor = editableText(page);
  await page.locator('.ep-content').filter({ has: editor })
    .getByRole('button', { name: 'Lisää kuva', exact: true }).click();
  const modal = page.locator('.imageselector');
  await modal.locator('input[type="file"]').setInputFiles('files/osaamismerkki_ikoni.png');
  await modal.locator('.form-content').filter({ hasText: 'Kuvateksti' })
    .getByRole('textbox').fill(imageCaption);
  await modal.locator('.form-content').filter({ hasText: 'Kuvan vaihtoehtoinen teksti' })
    .getByRole('textbox').fill(imageDescription);
  await modal.getByRole('button', { name: 'Lisää kuva', exact: true }).click();
  await expect(modal).toBeHidden();
  await checkImage(editor, imageCaption);
}

export async function lukioJulkinenOpsTarkistukset(testData: TestData) {
  let page = testData.page;

  await test.step('Opintopolku: julkaistu muotoilu, kuva ja selaimen historia', async () => {
    const overviewUrl = page.url();
    await page.locator('.navigation-tree').getByRole('link', { name: PERUSTE_SMOKE.tekstikappaleNimi }).click();
    const savedTitle = completedRichText(paikallisenTekstinAlku);
    const content = page.locator('.content .teksti').filter({ hasText: savedTitle });
    await checkRichText(content, savedTitle);
    await checkImage(content);

    await page.goBack();
    await expect(page).toHaveURL(overviewUrl);
    await expect(page.locator('h1')).toContainText(testData.opsNimi!);
    await expect(content).toBeHidden();

    await page.goForward();
    await checkRichText(content, savedTitle);
  });

  await tarkistaPdfSisalto(page.getByRole('link', { name: OPS_PDF_LINKKI }), [
    testData.opsNimi!,
    ...lukioPerusteTekstit(),
    ...oppiaineet.map((oppiaine) => oppiaine.oppimaaraNimi + ' opintojakso'),
  ]);

  await page.locator('.navigation-tree').getByText('Oppiaineet').click();
  for (const oppiaine of oppiaineet) {
    await page.locator('.navigation-tree').getByText(oppiaine.nimi).click();
    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.oppimaaraNimi);
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tehtava');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' lao');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoite');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' tavoitealue');
    await expect(page.locator('.content')).toContainText(oppiaine.nimi + ' osaamisen arviointi');
    await expect(page.locator('.content')).toContainText(oppiaine.oppimaaraNimi);
    await page.locator('.content').getByText(oppiaine.oppimaaraNimi).nth(0).click();

    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.oppimaaraNimi + ' opintojakso');
    await expect(page.locator('.navigation-tree')).toContainText(oppiaine.moduuliNimi);

    await page.locator('.navigation-tree').getByText(oppiaine.moduuliNimi).click();
    await expect(page.locator('.content')).toContainText('Pakollinen');
    await expect(page.locator('.content')).toContainText('4 op');
  }
}
