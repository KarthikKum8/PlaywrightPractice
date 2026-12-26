import { readCsv } from '../src/common/csvReader';
import { expect, test } from '../src/fixtures/testFixtures';
import type { CartRow } from '../src/types/testData';

test.describe('Cart', () => {
  for (const row of readCsv<CartRow>('cart.csv')) {
    test(`${row.testId}: ${row.description}`, async ({ loggedInProductsPage, cartPage }) => {
      for (const product of row.products.split(';')) {
        await loggedInProductsPage.addToCart(product);
      }
      await expect(loggedInProductsPage.cartCount).toHaveText(row.expectedCount);

      await loggedInProductsPage.openCart();
      await expect(cartPage.rows).toHaveCount(Number(row.expectedCount));
      await expect(cartPage.total).toHaveText(row.expectedTotal);
    });
  }

  test('removing an item updates the total', async ({ loggedInProductsPage, cartPage }) => {
    await loggedInProductsPage.addToCart('Backpack');
    await loggedInProductsPage.addToCart('Bike Light');
    await loggedInProductsPage.openCart();

    await cartPage.removeItem('Backpack');

    await expect(cartPage.rows).toHaveCount(1);
    await expect(cartPage.total).toHaveText('$9.99');
  });

  test('checkout shows a confirmation and empties the cart', { tag: '@smoke' }, async ({ loggedInProductsPage, cartPage }) => {
    await loggedInProductsPage.addToCart('T-Shirt');
    await loggedInProductsPage.openCart();

    await cartPage.checkoutButton.click();

    await expect(cartPage.confirmation).toBeVisible();
    await expect(cartPage.rows).toHaveCount(0);
  });
});
