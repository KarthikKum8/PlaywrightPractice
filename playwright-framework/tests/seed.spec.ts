import { expect, test } from '../src/fixtures/testFixtures';

// Starting point for the planner, generator and healer agents: they run this test
// to get a browser that is already logged in, then explore the app from there.
test.describe('Seed', () => {
  test('seed', async ({ loggedInProductsPage }) => {
    await expect(loggedInProductsPage.heading).toBeVisible();
  });
});
