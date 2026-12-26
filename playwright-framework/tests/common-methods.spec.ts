import fs from 'node:fs';
import { CommonMethods } from '../src/common/commonMethods';
import { expect, test } from '../src/fixtures/testFixtures';

// Working examples of the Selenium tasks people most often look for:
// alerts, window switching, dropdowns, downloads and screenshots.
test.describe('Common methods', () => {
  test('accepting a confirm dialog clears the cart', async ({ loggedInProductsPage, cartPage }) => {
    await loggedInProductsPage.addToCart('Backpack');
    await loggedInProductsPage.openCart();

    const message = await cartPage.common.acceptDialog(() => cartPage.clearCartButton.click());

    expect(message).toBe('Remove all items from the cart?');
    await expect(cartPage.rows).toHaveCount(0);
  });

  test('dismissing a confirm dialog keeps the cart', async ({ loggedInProductsPage, cartPage }) => {
    await loggedInProductsPage.addToCart('Backpack');
    await loggedInProductsPage.openCart();

    await cartPage.common.dismissDialog(() => cartPage.clearCartButton.click());

    await expect(cartPage.rows).toHaveCount(1);
  });

  test('a link can open a new tab', async ({ loggedInProductsPage }) => {
    const helpTab = await loggedInProductsPage.common.openNewTab(() => loggedInProductsPage.helpLink.click());

    await expect(helpTab.getByRole('heading', { name: 'Help centre' })).toBeVisible();
    await helpTab.close();
    await expect(loggedInProductsPage.heading).toBeVisible();
  });

  test('a dropdown changes the product order', async ({ loggedInProductsPage }) => {
    await loggedInProductsPage.sortBy('Price (high to low)');

    await expect(loggedInProductsPage.productNames.first()).toHaveText('Fleece Jacket');
    const names = await loggedInProductsPage.common.getTexts(loggedInProductsPage.productNames);
    expect(names).toEqual(['Fleece Jacket', 'Backpack', 'T-Shirt', 'Bike Light']);
  });

  test('a file can be downloaded', async ({ loggedInProductsPage, cartPage }, testInfo) => {
    await loggedInProductsPage.openCart();

    const file = await cartPage.common.downloadFile(() => cartPage.receiptLink.click(), testInfo.outputDir);

    expect(file.fileName).toBe('receipt.txt');
    expect(fs.readFileSync(file.path, 'utf-8')).toContain('Demo Shop receipt');
  });

  test('a screenshot can be attached to the report', async ({ loggedInProductsPage }, testInfo) => {
    await loggedInProductsPage.common.attachScreenshot(testInfo, 'products-page');

    expect(testInfo.attachments.map((attachment) => attachment.name)).toContain('products-page');
  });

  test('static helpers format test values', async () => {
    expect(CommonMethods.parsePrice('$1,234.50')).toBe(1234.5);
    expect(() => CommonMethods.parsePrice('free')).toThrow('Not a price');
    expect(CommonMethods.uniqueValue('order')).toMatch(/^order_\d+_\d+$/);
  });
});
