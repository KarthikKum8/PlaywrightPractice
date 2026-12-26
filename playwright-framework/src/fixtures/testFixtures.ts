import { test as base, expect } from '@playwright/test';
import { CommonMethods } from '../common/commonMethods';
import { findCsvRow } from '../common/csvReader';
import { CartPage } from '../pages/CartPage';
import { FlakyDemoPage } from '../pages/FlakyDemoPage';
import { LoginPage } from '../pages/LoginPage';
import { NetworkMockPage } from '../pages/NetworkMockPage';
import { PlaygroundPage } from '../pages/PlaygroundPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ShoppingMockPage } from '../pages/ShoppingMockPage';
import type { LoginRow } from '../types/testData';

type Fixtures = {
  loginPage: LoginPage;
  networkMockPage: NetworkMockPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  playground: PlaygroundPage;
  shoppingMockPage: ShoppingMockPage;
  flakyDemoPage: FlakyDemoPage;
  /** Same as productsPage, but already logged in with the first "success" row of login.csv. */
  loggedInProductsPage: ProductsPage;
  /** Writes a statement to the HTML report and the console for the current test. */
  report: (message: string) => void;
  /** Runs for every test: fails it on uncaught JavaScript errors and reports console errors. */
  browserErrorCheck: void;
};

type Options = {
  /** Uncaught errors a test should tolerate, such as known bugs in a site you do not control. */
  allowedPageErrors: RegExp[];
};

/** Tests import `test` and `expect` from this file instead of '@playwright/test'. */
export const test = base.extend<Fixtures & Options>({
  allowedPageErrors: [[], { option: true }],
  browserErrorCheck: [
    async ({ page, allowedPageErrors }, use, testInfo) => {
      const pageErrors: string[] = [];
      const consoleErrors = new Set<string>();
      page.on('pageerror', (error) => pageErrors.push(error.message));
      page.on('console', (message) => {
        // A missing site icon is common and harmless, and would otherwise appear on every test.
        const { url } = message.location();
        if (message.type() === 'error' && !url.endsWith('/favicon.ico')) {
          consoleErrors.add(url ? `${message.text()} (${url})` : message.text());
        }
      });

      await use();

      for (const message of consoleErrors) {
        testInfo.annotations.push({ type: 'Browser console error', description: message });
      }
      const unexpected = pageErrors.filter((message) => !allowedPageErrors.some((allowed) => allowed.test(message)));
      expect(unexpected, 'Uncaught JavaScript errors on the page').toEqual([]);
    },
    { auto: true },
  ],
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  networkMockPage: async ({ page }, use) => {
    await use(new NetworkMockPage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  playground: async ({ page }, use) => {
    await use(new PlaygroundPage(page));
  },
  shoppingMockPage: async ({ page }, use) => {
    await use(new ShoppingMockPage(page));
  },
  flakyDemoPage: async ({ page }, use) => {
    await use(new FlakyDemoPage(page));
  },
  report: async ({}, use, testInfo) => {
    await use((message) => CommonMethods.report(testInfo, message));
  },
  loggedInProductsPage: async ({ loginPage, productsPage }, use) => {
    const user = findCsvRow<LoginRow>('login.csv', (row) => row.expectedResult === 'success');
    await loginPage.open();
    await loginPage.login(user.username, user.password);
    await expect(productsPage.heading).toBeVisible();
    await use(productsPage);
  },
});

export { expect };
