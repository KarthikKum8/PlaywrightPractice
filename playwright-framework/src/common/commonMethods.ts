import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { HEALING_ATTACHMENT, resolveLocator, type HealingRecord } from './selfHealing';

/**
 * Reusable helpers for healing, textboxes, dropdowns, dialogs, tabs, downloads and reporting.
 * Clicking and waiting need no wrapper here: Playwright already auto-waits.
 */
export class CommonMethods {
  constructor(private readonly page: Page) {}

  // ---------- Self-healing ----------

  /**
   * Returns the primary locator if it works, otherwise the first backup that does.
   * Any use of a backup goes in the test's report and the healing report.
   * Name the locator after its page object, for example "LoginPage.loginButton".
   */
  async heal(name: string, primary: Locator, ...backups: Locator[]): Promise<Locator> {
    const { locator, healedBy } = await resolveLocator(name, primary, backups);
    if (healedBy) {
      const record: HealingRecord = { name, brokenLocator: String(primary), healedBy: String(healedBy) };
      const testInfo = test.info();
      CommonMethods.report(testInfo, `SELF-HEALED ${name}: ${record.brokenLocator} did not match, used ${record.healedBy}`);
      await testInfo.attach(HEALING_ATTACHMENT, { body: JSON.stringify(record), contentType: 'application/json' });
    }
    return locator;
  }

  // ---------- Textbox ----------

  /** Replaces the textbox content and checks the value was accepted. */
  async enterText(textbox: Locator, text: string): Promise<void> {
    await textbox.fill(text);
    await expect(textbox).toHaveValue(text);
  }

  /** Types one key at a time, for fields that react to each key press. */
  async typeText(textbox: Locator, text: string): Promise<void> {
    await textbox.pressSequentially(text);
    await expect(textbox).toHaveValue(text);
  }

  /** Adds text to the end of what the textbox already contains. */
  async appendText(textbox: Locator, text: string): Promise<void> {
    const expected = (await textbox.inputValue()) + text;
    await textbox.press('End');
    await textbox.pressSequentially(text);
    await expect(textbox).toHaveValue(expected);
  }

  /** Empties an input, textarea or contenteditable element and checks it is empty. */
  async clearText(textbox: Locator): Promise<void> {
    await textbox.clear();
    const isContentEditable = await textbox.evaluate((element) => (element as HTMLElement).isContentEditable);
    if (isContentEditable) {
      await expect(textbox).toHaveText('');
    } else {
      await expect(textbox).toHaveValue('');
    }
  }

  /** Returns the current value of a textbox. */
  async getTextValue(textbox: Locator): Promise<string> {
    return textbox.inputValue();
  }

  // ---------- Select (dropdown) ----------

  /** Selects the option showing this text. */
  async selectByLabel(dropdown: Locator, label: string): Promise<void> {
    await dropdown.selectOption({ label });
  }

  /** Selects the option with this value attribute. */
  async selectByValue(dropdown: Locator, value: string): Promise<void> {
    await dropdown.selectOption({ value });
  }

  /** Selects the option at this position, counting from 0. */
  async selectByIndex(dropdown: Locator, index: number): Promise<void> {
    await dropdown.selectOption({ index });
  }

  /** Selects the first option whose text matches the pattern. */
  async selectByPattern(dropdown: Locator, pattern: RegExp): Promise<void> {
    const options = await this.getSelectOptions(dropdown);
    const label = options.find((option) => pattern.test(option));
    if (label === undefined) {
      throw new Error(`No option matches ${pattern}. Options: ${options.join(', ')}`);
    }
    await this.selectByLabel(dropdown, label);
  }

  /** Multi-select: makes these labels the complete selection. */
  async selectMultiple(dropdown: Locator, labels: string[]): Promise<void> {
    await dropdown.selectOption(labels.map((label) => ({ label })));
  }

  /** Multi-select: adds one label and keeps what is already selected. */
  async addToSelection(dropdown: Locator, label: string): Promise<void> {
    await this.selectMultiple(dropdown, [...(await this.getSelectedLabels(dropdown)), label]);
  }

  /** Multi-select: removes one label and keeps the rest selected. */
  async removeFromSelection(dropdown: Locator, label: string): Promise<void> {
    const remaining = (await this.getSelectedLabels(dropdown)).filter((selected) => selected !== label);
    await this.selectMultiple(dropdown, remaining);
  }

  /** Returns the text of every option. Non-breaking spaces become normal spaces. */
  async getSelectOptions(dropdown: Locator): Promise<string[]> {
    return dropdown.locator('option').evaluateAll((options) =>
      options.map((option) => (option.textContent ?? '').replace(/ /g, ' ').trim()),
    );
  }

  /** Returns the text of every selected option. Non-breaking spaces become normal spaces. */
  async getSelectedLabels(dropdown: Locator): Promise<string[]> {
    return dropdown.evaluate((select) =>
      [...(select as HTMLSelectElement).selectedOptions].map((option) => (option.textContent ?? '').replace(/ /g, ' ').trim()),
    );
  }

  // ---------- Dialogs, tabs, downloads ----------

  /**
   * Accepts every dialog from now on and returns a live list of their messages.
   * Use this when one action opens several dialogs, such as a confirm followed by an alert.
   */
  collectDialogs(promptAnswer?: string): string[] {
    const messages: string[] = [];
    this.page.on('dialog', async (dialog) => {
      messages.push(dialog.message());
      await dialog.accept(promptAnswer);
    });
    return messages;
  }

  /** Runs an action that opens a JS alert/confirm/prompt, accepts it, returns its message. */
  async acceptDialog(action: () => Promise<void>): Promise<string> {
    let message = '';
    this.page.once('dialog', async (dialog) => {
      message = dialog.message();
      await dialog.accept();
    });
    await action();
    return message;
  }

  /** Runs an action that opens a JS alert/confirm/prompt, dismisses it, returns its message. */
  async dismissDialog(action: () => Promise<void>): Promise<string> {
    let message = '';
    this.page.once('dialog', async (dialog) => {
      message = dialog.message();
      await dialog.dismiss();
    });
    await action();
    return message;
  }

  /** Runs an action that opens a new tab/window and returns that tab, already loaded. */
  async openNewTab(action: () => Promise<void>): Promise<Page> {
    const [newPage] = await Promise.all([this.page.context().waitForEvent('page'), action()]);
    await newPage.waitForLoadState();
    return newPage;
  }

  /** Runs an action that starts a download, saves the file, returns its path and suggested name. */
  async downloadFile(action: () => Promise<void>, saveDir: string): Promise<{ path: string; fileName: string }> {
    const [download] = await Promise.all([this.page.waitForEvent('download'), action()]);
    const fileName = download.suggestedFilename();
    const path = `${saveDir}/${fileName}`;
    await download.saveAs(path);
    return { path, fileName };
  }

  /** Returns the visible, trimmed text of every element the locator matches. */
  async getTexts(locator: Locator): Promise<string[]> {
    return (await locator.allInnerTexts()).map((text) => text.trim());
  }

  /** Takes a full-page screenshot and attaches it to the HTML report. */
  async attachScreenshot(testInfo: TestInfo, name: string): Promise<void> {
    const body = await this.page.screenshot({ fullPage: true });
    await testInfo.attach(name, { body, contentType: 'image/png' });
  }

  /** Adds a statement to this test's entry in the HTML report and prints it to the console. */
  static report(testInfo: TestInfo, message: string): void {
    testInfo.annotations.push({ type: 'Report', description: message });
    console.log(`[${testInfo.title}] ${message}`);
  }

  /** Converts display text such as "$1,234.50" to the number 1234.5. */
  static parsePrice(text: string): number {
    const cleaned = text.replace(/[^0-9.-]/g, '');
    const value = Number(cleaned);
    if (cleaned === '' || Number.isNaN(value)) {
      throw new Error(`Not a price: "${text}"`);
    }
    return value;
  }

  /** Returns a value that is unique between runs, for fields such as email or order name. */
  static uniqueValue(prefix = 'test'): string {
    return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10_000)}`;
  }
}
