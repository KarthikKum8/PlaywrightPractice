import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class NetworkMockPage extends BasePage {
  protected readonly path = '/network.html';
  readonly loadButton: Locator;
  readonly products: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.loadButton = page.getByRole('button', { name: 'Load products' });
    this.products = page.getByRole('listitem');
    this.errorMessage = page.getByRole('alert');
  }

  async loadProducts(): Promise<void> {
    await this.loadButton.click();
  }
}
