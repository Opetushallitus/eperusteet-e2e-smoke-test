import { expect, Locator, Page } from '@playwright/test';
import { saveAndCheck, startEditMode } from '../../utils/commonmethods';

const imageCaption = 'Oppimisympäristö';
const imageDescription = 'Kuva oppimisympäristöstä';

export const completedRichText = (title: string) => `${title} tarkistettu`;

export function editableText(page: Page) {
  return page.locator('.ProseMirror[contenteditable="true"]:visible');
}

export async function checkRichText(content: Locator, title: string) {
  await expect(content.getByText(title, { exact: true })).toBeVisible();
  await expect(content.locator('ol > li > ul > li').getByText('Sisäkkäinen kohta', { exact: true })).toBeVisible();
  await expect(content.getByRole('columnheader', { name: 'Yhdistetty otsikko' }).and(content.locator('[colspan="2"]'))).toBeVisible();
  await expect(content.getByRole('cell', { name: 'Ääkkösiä' })).toBeVisible();
  await expect(content.getByRole('cell', { name: 'Toinen sarake' })).toBeVisible();
  await expect(content.getByRole('link', { name: 'Sisäinen linkki' })).toBeVisible();
}

export async function pasteRichText(editor: Locator, title: string) {
  const html = `
    <p>${title}</p>
    <ol><li><p>Ensimmäinen kohta</p><ul><li><p>Sisäkkäinen kohta</p></li></ul></li></ol>
    <table>
      <tr><th colspan="2">Yhdistetty otsikko</th></tr>
      <tr><td>Ääkkösiä</td><td>Toinen sarake</td></tr>
    </table>
    <p><a href="#testisisalto">Sisäinen linkki</a></p>`;

  await editor.focus();
  await editor.evaluate((element, html) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/html', html);
    element.dispatchEvent(new ClipboardEvent('paste', {
      clipboardData,
      bubbles: true,
      cancelable: true,
    }));
  }, html);

  await checkRichText(editor, title);
}

export async function addEditorImage(page: Page, editor: Locator) {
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
  await checkEditorImage(editor);
}

export async function reopenAndEditRichText(page: Page, editor: Locator, title: string) {
  await page.reload();
  await startEditMode(page);
  await checkRichText(editor, title);
  const image = await checkEditorImage(editor);
  await image.click();
  const modal = page.locator('.imageselector');
  await expect(modal.locator('.form-content').filter({ hasText: 'Kuvan vaihtoehtoinen teksti' })
    .getByRole('textbox')).toHaveValue(imageDescription);
  await modal.getByRole('button', { name: 'Peruuta', exact: true }).click();
  await expect(modal).toBeHidden();

  const paragraph = editor.getByText(title, { exact: true });
  await paragraph.click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' muokattu');
  await expect(paragraph).toBeHidden();
  await expect(editor.getByText(`${title} muokattu`, { exact: true })).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(paragraph).toBeVisible();
  await paragraph.click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' tarkistettu');
  await expect(editor.getByText(completedRichText(title), { exact: true })).toBeVisible();
  await saveAndCheck(page);

  await page.reload();
}

async function checkEditorImage(editor: Locator) {
  const figure = editor.locator('figure').filter({ hasText: imageCaption });
  const image = figure.getByRole('img');
  await expect(image).toBeVisible();
  await expect(figure.locator('figcaption')).toHaveText(imageCaption);
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  return image;
}
