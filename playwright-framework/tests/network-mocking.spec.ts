import { readCsv } from '../src/common/csvReader';
import { expect, test } from '../src/fixtures/testFixtures';
import type { NetworkProductRow } from '../src/types/testData';

const products = readCsv<NetworkProductRow>('network-products.csv');

test.describe('Network mocking', () => {
  test('a mocked API response renders deterministic products', async ({ page, networkMockPage, report }) => {
    await page.route('**/api/products', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(products),
      }),
    );

    await networkMockPage.open();
    await networkMockPage.loadProducts();

    await expect(networkMockPage.products).toHaveText(
      products.map((product) => `${product.name} - $${product.price}`),
    );
    report(`Mocked API returned ${products.length} products`);
  });

  test('an API error response can be tested without a failing server', async ({ page, networkMockPage, report }) => {
    await page.route('**/api/products', (route) => route.fulfill({ status: 503 }));

    await networkMockPage.open();
    await networkMockPage.loadProducts();

    await expect(networkMockPage.errorMessage).toHaveText('Could not load products (503).');
    report('The page displayed its service-unavailable message for a mocked 503 response');
  });
});
