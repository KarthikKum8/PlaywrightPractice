import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/';
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', { name: 'Log in' });
    this.errorMessage = page.getByRole('alert');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    // Self-healing demo: '#old-login-btn' is out of date on purpose, so every login heals
    // with loginButton and shows up in healing-report/healing-report.md.
    // Remove this heal() call and click loginButton directly to stop the demo.
    const button = await this.common.heal('LoginPage.loginButton', this.page.locator('#old-login-btn'), this.loginButton);
    await button.click();
  }
}
