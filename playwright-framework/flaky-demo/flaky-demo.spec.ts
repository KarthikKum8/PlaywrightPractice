import { expect, test } from '../src/fixtures/testFixtures';

// Deliberately unreliable: the site shows this link on only some page loads.
// It runs only with `npm run test:flaky-demo`, so it cannot affect normal runs.
test('FLAKY-01: Gallery link is shown', async ({ flakyDemoPage, report }) => {
  await flakyDemoPage.open();

  await expect(flakyDemoPage.galleryLink).toBeVisible();

  report('Gallery link was shown on this page load');
});
