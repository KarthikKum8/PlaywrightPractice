import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  protected readonly path = '/products.html';
  readonly heading: Locator;
  readonly productNames: Locator;
  readonly cartCount: Locator;
  readonly cartLink: Locator;
  readonly helpLink: Locator;
  readonly sortDropdown: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Products' });
    this.productNames = page.locator('#products .name');
    this.cartCount = page.getByTestId('cart-count');
    this.cartLink = page.getByRole('link', { name: /^Cart/ });
    this.helpLink = page.getByRole('link', { name: 'Help' });
    this.sortDropdown = page.getByLabel('Sort by');
  }

  private productCard(productName: string): Locator {
    return this.page.getByRole('listitem').filter({ hasText: productName });
  }

  async addToCart(productName: string): Promise<void> {
    await this.productCard(productName).getByRole('button', { name: 'Add to cart' }).click();
  }

  async sortBy(optionLabel: string): Promise<void> {
    await this.sortDropdown.selectOption({ label: optionLabel });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
