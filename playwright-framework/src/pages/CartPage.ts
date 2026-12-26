import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';
  readonly rows: Locator;
  readonly total: Locator;
  readonly clearCartButton: Locator;
  readonly checkoutButton: Locator;
  readonly confirmation: Locator;
  readonly receiptLink: Locator;

  constructor(page: Page) {
    super(page);
    this.rows = page.locator('#cart-rows tr');
    this.total = page.getByTestId('cart-total');
    this.clearCartButton = page.getByRole('button', { name: 'Clear cart' });
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
    this.confirmation = page.getByRole('status');
    this.receiptLink = page.getByRole('link', { name: 'Download receipt' });
  }

  async removeItem(productName: string): Promise<void> {
    await this.rows.filter({ hasText: productName }).getByRole('button', { name: 'Remove' }).click();
  }
}
