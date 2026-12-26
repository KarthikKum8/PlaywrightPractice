import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ShoppingMockPage extends BasePage {
  protected readonly path = '/shopping-mock.html';
  readonly screen: Locator;
  readonly heading: Locator;
  readonly products: Locator;
  readonly totals: Locator;
  readonly outOfStockButton: Locator;
  readonly log: Locator;
  readonly message: Locator;
  readonly couponCode: Locator;
  readonly fullName: Locator;
  readonly address: Locator;
  readonly pinCode: Locator;
  readonly payment: Locator;

  constructor(page: Page) {
    super(page);
    this.screen = page.locator('#screen');
    this.heading = this.screen.getByRole('heading', { level: 2 });
    this.products = page.locator('#screen .item');
    this.totals = this.screen.locator('.row');
    this.outOfStockButton = this.product('Running shoes').getByRole('button');
    this.log = page.locator('#log');
    this.message = page.locator('#msg');
    this.couponCode = page.getByLabel('Coupon code');
    this.fullName = page.getByLabel('Full name');
    this.address = page.getByLabel('Address');
    this.pinCode = page.getByLabel('PIN code');
    this.payment = page.getByLabel('Payment');
  }

  async addProduct(name: string): Promise<void> {
    await this.product(name).getByRole('button', { name: 'Add' }).click();
  }

  async openCart(): Promise<void> {
    await this.page.getByRole('button', { name: 'View cart' }).click();
  }

  async increaseProduct(name: string): Promise<void> {
    await this.product(name).getByRole('button', { name: 'Increase' }).click();
  }

  async applyCoupon(code: string): Promise<void> {
    await this.common.enterText(this.couponCode, code);
    await this.page.getByRole('button', { name: 'Apply coupon' }).click();
  }

  async openCheckout(): Promise<void> {
    await this.page.getByRole('button', { name: 'Checkout', exact: true }).click();
  }

  async enterCheckoutDetails(name: string, address: string, pinCode: string): Promise<void> {
    await this.common.enterText(this.fullName, name);
    await this.common.enterText(this.address, address);
    await this.common.enterText(this.pinCode, pinCode);
  }

  async choosePayment(value: string): Promise<void> {
    await this.common.selectByValue(this.payment, value);
  }

  async placeOrder(): Promise<void> {
    await this.page.getByRole('button', { name: 'Place order' }).click();
  }

  product(name: string): Locator {
    return this.products.filter({ hasText: name });
  }
}
