import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** A public practice page whose "Gallery" link appears at random, on purpose. */
export class FlakyDemoPage extends BasePage {
  protected readonly path = 'https://the-internet.herokuapp.com/disappearing_elements';
  readonly galleryLink: Locator;

  constructor(page: Page) {
    super(page);
    this.galleryLink = page.getByRole('link', { name: 'Gallery' });
  }
}
