import { expect, test } from "@playwright/test";
import { OPS_PDF_LINKKI, saveAndCheck, startEditMode, tarkistaPdfSisalto } from "../../utils/commonmethods";
import { perusteenTekstikappale, PERUSTE_SMOKE } from "./perusteSisalto";
import { addEditorImage, checkRichText, completedRichText, editableText, pasteRichText, reopenAndEditRichText } from "../utils/richText";
import { TestData } from "../utils/testUtils";

export async function varhaiskasvatusSisallot({ page }: TestData) {
  await perusteenTekstikappale(page);

  await test.step('ePerusteet: muotoillun tekstin ja kuvan tallennus ja uudelleenavaus', async () => {
    const title = PERUSTE_SMOKE.tekstikappaleTeksti;
    await startEditMode(page);
    const editor = editableText(page);
    await editor.press('Control+a');
    await pasteRichText(editor, title);
    await addEditorImage(page, editor);
    await saveAndCheck(page);
    await reopenAndEditRichText(page, editor, title);
    const savedTitle = completedRichText(title);
    await checkRichText(page.locator('.ProseMirror').filter({ hasText: savedTitle }), savedTitle);
  });
}

export async function varhaiskasvatusJulkinenOpsTarkistukset(testData: TestData) {
  let page = testData.page;

  await expect(page.locator('.navigation-tree')).toContainText(PERUSTE_SMOKE.tekstikappaleNimi);
  await page.locator('.navigation-tree').getByText(PERUSTE_SMOKE.tekstikappaleNimi).click();
  await expect(page.locator('.content')).toContainText(PERUSTE_SMOKE.tekstikappaleTeksti);

  await tarkistaPdfSisalto(page.getByRole('link', { name: OPS_PDF_LINKKI }), [
    testData.opsNimi!,
    PERUSTE_SMOKE.tekstikappaleNimi,
    PERUSTE_SMOKE.tekstikappaleTeksti,
  ]);
}
