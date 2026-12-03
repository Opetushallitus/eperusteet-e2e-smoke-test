import { expect, Locator, Page, Response } from '@playwright/test';
import { saveAndCheck, startEditMode } from '../../utils/commonmethods';

const linkTarget = '#testisisalto';
export const imageCaption = 'Oppimisympäristö';
export const imageDescription = 'Kuva oppimisympäristöstä';

export function editableText(page: Page) {
  return page.locator('.ProseMirror[contenteditable="true"]:visible');
}

export async function checkRichText(content: Locator, title: string) {
  await expect(content.getByText(title, { exact: true })).toBeVisible();
  await expect(content.locator('ol > li > ul > li')).toHaveText('Sisäkkäinen kohta');
  await expect(content.getByRole('columnheader', { name: 'Yhdistetty otsikko' })).toHaveAttribute('colspan', '2');
  await expect(content.getByRole('cell', { name: 'Ääkkösiä' })).toBeVisible();
  await expect(content.getByRole('cell', { name: 'Toinen sarake' })).toBeVisible();
  await expect(content.getByRole('link', { name: 'Sisäinen linkki' })).toHaveAttribute('href', linkTarget);
}

export async function pasteRichText(editor: Locator, title: string) {
  const html = `
    <p>${title}</p>
    <ol><li><p>Ensimmäinen kohta</p><ul><li><p>Sisäkkäinen kohta</p></li></ul></li></ol>
    <table>
      <tr><th colspan="2">Yhdistetty otsikko</th></tr>
      <tr><td>Ääkkösiä</td><td>Toinen sarake</td></tr>
    </table>
    <p><a href="${linkTarget}">Sisäinen linkki</a></p>`;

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

export async function checkAuthenticatedAction(
  page: Page,
  matches: (response: Response) => boolean,
  action: () => Promise<void>,
) {
  // Axios reads the cookie visible to the UI when it builds the request.
  const csrfCookie = await page.evaluate(() => {
    const value = document.cookie.match(/(?:^|;\s*)CSRF=([^;]*)/)?.[1];
    return value ? decodeURIComponent(value) : null;
  });
  const [response] = await Promise.all([
    page.waitForResponse(matches, { timeout: 30_000 }),
    action(),
  ]);
  expect(response.ok(), `Save or upload returned HTTP ${response.status()}`).toBeTruthy();
  const request = response.request();
  expect(await request.headerValue('caller-id')).toContain('eperusteet');
  const csrfHeader = await request.headerValue('csrf');
  expect(csrfHeader === csrfCookie, 'The CSRF header reflects the cookie visible to the UI').toBe(true);
  return response;
}

export async function saveRichText(page: Page, endpoint: RegExp) {
  await checkAuthenticatedAction(
    page,
    response => ['POST', 'PUT'].includes(response.request().method()) && endpoint.test(new URL(response.url()).pathname),
    () => saveAndCheck(page),
  );
}

export async function reopenAndEditRichText(
  page: Page,
  editor: Locator,
  title: string,
  endpoint: RegExp,
  image = false,
) {
  await page.reload();
  await startEditMode(page);
  await checkRichText(editor, title);
  await expect(editor.locator('xpath=ancestor::*[contains(@class, "is-invalid-html")]')).toHaveCount(0);
  if (image) {
    await checkImage(editor, imageCaption);
  }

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
  await expect(editor.getByText(`${title} tarkistettu`, { exact: true })).toBeVisible();
  await saveRichText(page, endpoint);

  await page.reload();
}

export async function checkImage(content: Locator, name = imageDescription) {
  const image = content.getByRole('img', { name, exact: true });
  await expect(image).toBeVisible();
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty('complete', true);
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
}
