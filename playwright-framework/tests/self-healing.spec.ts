import type { Page } from '@playwright/test';
import { resolveLocator } from '../src/common/selfHealing';
import { expect, test } from '../src/fixtures/testFixtures';

// These tests call resolveLocator directly, not common.heal(), so these deliberate
// heals do not appear in the healing report. PG-01 covers heal() and the report.
const PAGE = `
  <button id="save">Save</button>
  <button class="item">Item</button>
  <button class="item">Item</button>
  <button id="hidden" style="display:none">Hidden</button>
`;

const missing = (page: Page, id = 'missing') => page.locator(`#${id}`);
const save = (page: Page) => page.getByRole('button', { name: 'Save' });

test.describe('Self-healing helper', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(PAGE);
  });

  test('uses the primary locator when it works, without healing', async ({ page }) => {
    const { locator, healedBy } = await resolveLocator('save', page.locator('#save'), [save(page)]);

    expect(healedBy).toBeUndefined();
    await expect(locator).toHaveId('save');
  });

  test('heals with a backup when the primary is out of date', async ({ page }) => {
    const backup = save(page);

    const { locator, healedBy } = await resolveLocator('save', missing(page), [backup]);

    expect(healedBy).toBe(backup);
    await expect(locator).toHaveId('save');
  });

  test('tries backups in order until one works', async ({ page }) => {
    const secondBackup = page.getByText('Save', { exact: true });

    const { healedBy } = await resolveLocator('save', missing(page), [missing(page, 'alsoMissing'), secondBackup]);

    expect(healedBy).toBe(secondBackup);
  });

  test('skips a backup that matches several elements', async ({ page }) => {
    const ambiguous = page.locator('.item');
    const unique = save(page);

    const { healedBy } = await resolveLocator('save', missing(page), [ambiguous, unique]);

    expect(healedBy).toBe(unique);
  });

  test('fails rather than guess when only an ambiguous backup matches', async ({ page }) => {
    await expect(resolveLocator('item', missing(page), [page.locator('.item')])).rejects.toThrow(
      /Self-healing failed for "item".*matched 2/,
    );
  });

  test('does not heal to a hidden element', async ({ page }) => {
    await expect(resolveLocator('hidden', missing(page), [page.locator('#hidden')])).rejects.toThrow(
      /Self-healing failed for "hidden"/,
    );
  });

  test('waits for an element that appears late', async ({ page }) => {
    await page.evaluate(() => {
      setTimeout(() => document.body.insertAdjacentHTML('beforeend', '<button id="late">Late</button>'), 1_000);
    });

    const { locator, healedBy } = await resolveLocator('late', page.locator('#late'), []);

    expect(healedBy).toBeUndefined();
    await expect(locator).toHaveText('Late');
  });
});
