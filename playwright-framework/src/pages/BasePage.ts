import type { Page } from '@playwright/test';
import { CommonMethods } from '../common/commonMethods';

/** Parent of every page object. Each child sets its own path relative to baseURL. */
export abstract class BasePage {
  protected abstract readonly path: string;
  readonly common: CommonMethods;

  constructor(readonly page: Page) {
    this.common = new CommonMethods(page);
  }

  async open(): Promise<void> {
    await this.page.goto(this.path);
  }
}
