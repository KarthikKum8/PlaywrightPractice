import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export const PLAYGROUND_URL = 'http://uitestingplayground.com';

/** Every practice page of uitestingplayground.com, with locators grouped by option. */
export class PlaygroundPage extends BasePage {
  protected readonly path = '/';
  readonly optionLinks = this.page.locator('h3 a');
  readonly heading = this.page.locator('section h3').first();
  readonly status = this.page.locator('#opstatus');

  readonly classAttribute = {
    primaryButton: this.page.locator('button.btn-primary'),
  };

  readonly hiddenLayers = {
    greenButton: this.page.locator('#greenButton'),
    blueButton: this.page.locator('#blueButton'),
    warning: this.page.locator('p.bg-warning'),
  };

  readonly loadDelay = {
    button: this.page.getByRole('button', { name: 'Button Appearing After Delay' }),
  };

  readonly ajax = {
    button: this.page.getByRole('button', { name: 'Button Triggering AJAX Request' }),
    label: this.page.locator('#content p.bg-success'),
  };

  readonly clientDelay = {
    button: this.page.getByRole('button', { name: 'Button Triggering Client Side Logic' }),
    label: this.page.locator('#content p.bg-success'),
  };

  readonly click = {
    button: this.page.locator('#badButton'),
  };

  readonly textInput = {
    nameBox: this.page.getByLabel('Set New Button Name'),
    button: this.page.locator('#updatingButton'),
  };

  readonly scrollbars = {
    button: this.page.getByRole('button', { name: 'Hiding Button' }),
  };

  readonly dynamicTable = {
    headers: this.page.getByRole('columnheader'),
    rows: this.page.getByRole('row'),
    chromeCpuLabel: this.page.locator('p.bg-warning'),
  };

  readonly verifyText = {
    welcome: this.page.locator('.bg-primary .badge-secondary'),
  };

  readonly progressBar = {
    startButton: this.page.getByRole('button', { name: 'Start' }),
    stopButton: this.page.getByRole('button', { name: 'Stop' }),
    bar: this.page.getByRole('progressbar'),
    result: this.page.locator('#result'),
  };

  readonly visibility = {
    hideButton: this.page.locator('#hideButton'),
    removed: this.page.locator('#removedButton'),
    zeroWidth: this.page.locator('#zeroWidthButton'),
    overlapped: this.page.locator('#overlappedButton'),
    transparent: this.page.locator('#transparentButton'),
    invisible: this.page.locator('#invisibleButton'),
    notDisplayed: this.page.locator('#notdisplayedButton'),
    offscreen: this.page.locator('#offscreenButton'),
  };

  readonly sampleApp = {
    username: this.page.getByPlaceholder('User Name'),
    password: this.page.getByPlaceholder('********'),
    loginButton: this.page.locator('#login'),
    status: this.page.locator('#loginstatus'),
  };

  readonly mouseOver = {
    clickMeLink: this.page.locator('a', { hasText: /^Click me$/ }),
    clickCount: this.page.locator('#clickCount'),
    linkButton: this.page.locator('a', { hasText: /^Link Button$/ }),
    linkButtonCount: this.page.locator('#clickButtonCount'),
  };

  readonly nonBreakingSpace = {
    button: this.page.getByRole('button', { name: 'My Button' }),
  };

  readonly overlapped = {
    nameBox: this.page.getByPlaceholder('Name'),
  };

  readonly shadowDom = {
    generateButton: this.page.locator('guid-generator #buttonGenerate'),
    copyButton: this.page.locator('guid-generator #buttonCopy'),
    guidField: this.page.locator('guid-generator #editField'),
  };

  readonly alerts = {
    alertButton: this.page.locator('#alertButton'),
    confirmButton: this.page.locator('#confirmButton'),
    promptButton: this.page.locator('#promptButton'),
  };

  private readonly uploadFrame = this.page.frameLocator('iframe');
  readonly upload = {
    fileInput: this.uploadFrame.locator('#browse'),
    panel: this.uploadFrame.locator('#root'),
  };

  readonly animation = {
    startButton: this.page.locator('#animationButton'),
    movingButton: this.page.locator('#movingTarget'),
  };

  readonly disabledInput = {
    textbox: this.page.locator('#inputField'),
    enableButton: this.page.locator('#enableButton'),
  };

  readonly autoWait = {
    elementType: this.page.locator('#element-type'),
    visibleCheckbox: this.page.getByLabel('Visible'),
    editableCheckbox: this.page.getByLabel('Editable'),
    apply3sButton: this.page.locator('#applyButton3'),
    target: this.page.locator('#target'),
  };

  private readonly outerFrame = this.page.frameLocator('#frame-outer');
  private readonly innerFrame = this.outerFrame.frameLocator('#frame-inner');
  readonly frames = {
    outerEditButton: this.outerFrame.getByRole('button', { name: 'Edit' }),
    outerResult: this.outerFrame.locator('#result'),
    innerSubmitButton: this.innerFrame.getByRole('button', { name: 'Submit' }),
    innerResult: this.innerFrame.locator('#result'),
  };

  readonly geolocation = {
    requestButton: this.page.getByRole('button', { name: 'Request Location' }),
    location: this.page.locator('#location'),
  };

  readonly clearInput = {
    fields: this.page.locator('.clear-target'),
  };

  readonly scrollToClick = {
    pageButton: this.page.locator('#scrollTarget1'),
    containerButton: this.page.locator('#scrollTarget2'),
    nestedButton: this.page.locator('#scrollTarget3'),
    hoverRow: this.page.locator('#targetRow4'),
    hoverButton: this.page.locator('#scrollTarget4'),
    progress: this.page.locator('#progressText'),
  };

  readonly cssSelectors = {
    byId: this.page.locator('#primary-btn'),
    byClass: this.page.locator('.css-btn.highlight'),
    byAttribute: this.page.locator('[data-status="active"]'),
    usernameByTestId: this.page.getByTestId('username-input'),
    specialListItem: this.page.locator('.combo-list > .combo-item.special'),
    adjacentSibling: this.page.locator('.first-para + .second-para'),
    generalSibling: this.page.locator('.first-para ~ .following-span'),
    nthChildCell: this.page.locator('#selector-table tr:nth-child(3) td:nth-child(2)'),
    visibleButton: this.page.locator('#visible-btn'),
    displayNoneButton: this.page.locator('#hidden-display'),
    visibilityHiddenButton: this.page.locator('#hidden-visibility'),
    deepShadowButton: this.page.locator('#shadow-btn-l3'),
    deepShadowInput: this.page.locator('#shadow-input-l3'),
  };

  readonly select = {
    language: this.page.locator('#selectLanguage'),
    languageStatus: this.page.locator('#statusLanguage'),
    city: this.page.locator('#selectCity'),
    cityStatus: this.page.locator('#statusCity'),
    product: this.page.locator('#selectProduct'),
    productStatus: this.page.locator('#statusProduct'),
    colors: this.page.locator('#selectColors'),
    colorsStatus: this.page.locator('#statusColors'),
    fruits: this.page.locator('#selectFruits'),
    fruitsStatus: this.page.locator('#statusFruits'),
  };

  /**
   * Self-healing: tries the recorded ID, then role and name, then exact text.
   * The site generates a new ID on every load, so a backup is used here.
   */
  async getDynamicIdButton(): Promise<Locator> {
    return this.common.heal(
      'PlaygroundPage.dynamicIdButton',
      this.page.locator('[id="24313100-1e7c-f68e-0ba5-b794374c9f59"]'),
      this.page.getByRole('button', { name: 'Button with Dynamic ID', exact: true }),
      this.page.getByText('Button with Dynamic ID', { exact: true }),
    );
  }

  /** Goes to the home page and follows the link for one option. */
  async openOption(optionName: string): Promise<void> {
    await this.open();
    await this.optionLinks.getByText(optionName, { exact: true }).click();
  }

  /** Reads a cell from the dynamic table, whose rows and columns change order on each load. */
  async getTableCell(rowName: string, columnName: string): Promise<string> {
    const columnIndex = (await this.common.getTexts(this.dynamicTable.headers)).indexOf(columnName);
    if (columnIndex < 0) {
      throw new Error(`Column not found: ${columnName}`);
    }
    return this.dynamicTable.rows.filter({ hasText: rowName }).getByRole('cell').nth(columnIndex).innerText();
  }

  async getProgressPercent(): Promise<number> {
    return Number(await this.progressBar.bar.getAttribute('aria-valuenow'));
  }

  /** Scrolls the field to the top of its container, clear of the element covering it. */
  async scrollOverlappedNameBoxIntoView(): Promise<void> {
    await this.overlapped.nameBox.evaluate((element) => element.scrollIntoView({ block: 'start' }));
  }

  async uploadTextFile(fileName: string, content: string): Promise<void> {
    await this.upload.fileInput.setInputFiles({
      name: fileName,
      mimeType: 'text/plain',
      buffer: Buffer.from(content),
    });
  }

  /**
   * Browsers remove the clipboard on HTTP pages, and this site is HTTP only.
   * Call before the page loads to give it a stand-in that records what it copies.
   */
  async simulateClipboard(): Promise<void> {
    await this.page.addInitScript(() => {
      const recorder = window as unknown as { copiedText?: string };
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            recorder.copiedText = text;
          },
        },
      });
    });
  }

  async getSimulatedClipboardText(): Promise<string | undefined> {
    return this.page.evaluate(() => (window as unknown as { copiedText?: string }).copiedText);
  }

  /**
   * Browsers also refuse real location requests on HTTP pages.
   * Call before the page loads to make the location request succeed with these coordinates.
   */
  async simulateLocation(latitude: number, longitude: number): Promise<void> {
    await this.page.addInitScript(
      ({ latitude, longitude }) => {
        navigator.geolocation.getCurrentPosition = (success) =>
          success({ coords: { latitude, longitude } } as GeolocationPosition);
      },
      { latitude, longitude },
    );
  }
}
