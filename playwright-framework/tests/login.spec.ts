import { readCsv } from '../src/common/csvReader';
import { expect, test } from '../src/fixtures/testFixtures';
import type { LoginRow } from '../src/types/testData';

test.describe('Login', () => {
  // One test is generated per CSV row, like a TestNG @DataProvider.
  for (const row of readCsv<LoginRow>('login.csv')) {
    const tag = row.expectedResult === 'success' ? ['@smoke'] : [];

    test(`${row.testId}: ${row.description}`, { tag }, async ({ loginPage, productsPage }) => {
      await loginPage.open();
      await loginPage.login(row.username, row.password);

      if (row.expectedResult === 'success') {
        await expect(productsPage.heading).toBeVisible();
      } else {
        await expect(loginPage.errorMessage).toHaveText(row.expectedMessage);
      }
    });
  }
});
