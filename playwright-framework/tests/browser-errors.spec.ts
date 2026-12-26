import { expect, test } from '../src/fixtures/testFixtures';

const THROWS_ERROR = '<script>throw new Error("known problem")</script>';

test.describe('Browser error check', () => {
  test('a clean page passes', async ({ page }) => {
    await page.setContent('<h1>Clean</h1>');

    await expect(page.getByRole('heading')).toHaveText('Clean');
  });

  test('an uncaught JavaScript error fails the test', async ({ page }) => {
    test.fail();

    await page.setContent(THROWS_ERROR);
  });

  test.describe('with an allowed error', () => {
    test.use({ allowedPageErrors: [/known problem/] });

    test('the listed error does not fail the test', async ({ page }) => {
      await page.setContent(THROWS_ERROR);
    });

    test('an error that is not listed still fails the test', async ({ page }) => {
      test.fail();

      await page.setContent('<script>throw new Error("a different problem")</script>');
    });
  });

  test('a console error does not fail the test', async ({ page }) => {
    await page.setContent('<script>console.error("logged problem")</script>');

    await expect.poll(() => page.consoleMessages().then((messages) => messages.map((m) => m.text()))).toContain('logged problem');
  });
});
