import { findCsvRow, readCsv } from '../src/common/csvReader';
import { expect, test } from '../src/fixtures/testFixtures';
import { PLAYGROUND_URL, type PlaygroundPage } from '../src/pages/PlaygroundPage';
import type { PlaygroundOptionRow, PlaygroundValueRow } from '../src/types/testData';

const value = (key: string): string =>
  findCsvRow<PlaygroundValueRow>('playground-values.csv', (row) => row.key === key).value;

test.use({ baseURL: PLAYGROUND_URL });

/** Follows the option's link from the home page and validates the page that opens. */
async function openOption(playground: PlaygroundPage, report: (message: string) => void, optionName: string) {
  const row = findCsvRow<PlaygroundOptionRow>('playground-options.csv', (r) => r.option === optionName);
  await playground.openOption(row.option);
  await expect(playground.page).toHaveURL(new RegExp(`${row.path}$`));
  await expect(playground.heading).toHaveText(row.heading);
  report(`Opened "${row.option}" from the home page at ${row.path}`);
}

test.describe('UI Test Automation Playground', () => {
  test('PG-00: home page lists every option', async ({ playground, report }) => {
    const expected = readCsv<PlaygroundOptionRow>('playground-options.csv').map((row) => row.option);

    await playground.open();

    await expect(playground.optionLinks).toHaveText(expected);
    report(`Home page lists all ${expected.length} options`);
  });

  test('PG-01: Dynamic ID', async ({ playground, report }) => {
    await openOption(playground, report, 'Dynamic ID');

    const button = await playground.getDynamicIdButton();
    await expect(button).toHaveText('Button with Dynamic ID');
    await button.click();

    report('Button with the dynamic ID was found and clicked');
  });

  test('PG-02: Class Attribute', async ({ playground, report }) => {
    await openOption(playground, report, 'Class Attribute');

    const message = await playground.common.acceptDialog(() => playground.classAttribute.primaryButton.click());

    expect(message).toBe('Primary button pressed');
    report(`Primary button found by class. Alert said: "${message}"`);
  });

  test('PG-03: Hidden Layers', async ({ playground, report }) => {
    await openOption(playground, report, 'Hidden Layers');

    await playground.hiddenLayers.greenButton.click();
    await expect(playground.hiddenLayers.blueButton).toBeVisible();

    // The blue button now covers the green one, so a second click must not reach it.
    await expect(playground.hiddenLayers.greenButton.click({ timeout: 2_000 })).rejects.toThrow();
    await expect(playground.hiddenLayers.warning).toHaveCount(0);
    report('Green button could not be clicked twice because the blue button covers it');
  });

  test('PG-04: Load Delay', async ({ playground, report }) => {
    await openOption(playground, report, 'Load Delay');

    await expect(playground.loadDelay.button).toBeVisible();
    await playground.loadDelay.button.click();

    report('Button that appears after the slow page load was clicked');
  });

  test('PG-05: AJAX Data', async ({ playground, report }) => {
    test.setTimeout(60_000);
    await openOption(playground, report, 'AJAX Data');

    await playground.ajax.button.click();

    await expect(playground.ajax.label).toHaveText('Data loaded with AJAX get request.', { timeout: 25_000 });
    report('Label appeared after the AJAX request finished');
  });

  test('PG-06: Client Side Delay', async ({ playground, report }) => {
    test.setTimeout(60_000);
    await openOption(playground, report, 'Client Side Delay');

    await playground.clientDelay.button.click();

    await expect(playground.clientDelay.label).toHaveText('Data calculated on the client side.', { timeout: 25_000 });
    report('Label appeared after the client side calculation finished');
  });

  test('PG-07: Click', async ({ playground, report }) => {
    await openOption(playground, report, 'Click');

    await playground.click.button.click();

    await expect(playground.click.button).toHaveClass(/btn-success/);
    report('Button that ignores DOM click events accepted a real mouse click and turned green');
  });

  test('PG-08: Text Input', async ({ playground, report }) => {
    await openOption(playground, report, 'Text Input');
    const expectedName = value('buttonNameStart') + value('buttonNameEnd');

    await playground.common.enterText(playground.textInput.nameBox, value('buttonNameStart'));
    await playground.common.appendText(playground.textInput.nameBox, value('buttonNameEnd'));
    await playground.textInput.button.click();

    await expect(playground.textInput.button).toHaveText(expectedName);
    report(`Button was renamed to "${expectedName}"`);
  });

  test('PG-09: Scrollbars', async ({ playground, report }) => {
    await openOption(playground, report, 'Scrollbars');

    await playground.scrollbars.button.click();

    await expect(playground.scrollbars.button).toBeInViewport();
    report('Button hidden behind scrollbars was scrolled into view and clicked');
  });

  test('PG-10: Dynamic Table', async ({ playground, report }) => {
    await openOption(playground, report, 'Dynamic Table');

    const chromeCpu = await playground.getTableCell('Chrome', 'CPU');

    await expect(playground.dynamicTable.chromeCpuLabel).toHaveText(`Chrome CPU: ${chromeCpu}`);
    report(`Chrome CPU in the table (${chromeCpu}) matches the label`);
  });

  test('PG-11: Verify Text', async ({ playground, report }) => {
    await openOption(playground, report, 'Verify Text');

    await expect(playground.verifyText.welcome).toHaveText('Welcome UserName!');

    report('Text split across nested elements with extra spaces reads "Welcome UserName!"');
  });

  test('PG-12: Progress Bar', async ({ playground, report }) => {
    test.setTimeout(90_000);
    await openOption(playground, report, 'Progress Bar');

    await playground.progressBar.startButton.click();
    // The bar's speed is random, so wait for "at least 75" rather than exactly 75.
    await expect
      .poll(() => playground.getProgressPercent(), { timeout: 60_000, intervals: [50] })
      .toBeGreaterThanOrEqual(75);
    await playground.progressBar.stopButton.click();

    // The result is how far past 75% the bar got. How far depends on the bar's random speed,
    // so check that Stop froze the bar and that the result matches where it stopped.
    const stoppedAt = await playground.getProgressPercent();
    await expect(playground.progressBar.result).toHaveText(new RegExp(`^Result: ${stoppedAt - 75}, duration: \\d+$`));
    await expect(playground.progressBar.bar).toHaveAttribute('aria-valuenow', String(stoppedAt));
    report(`Progress stopped at ${stoppedAt}%. ${await playground.progressBar.result.innerText()}`);
  });

  test('PG-13: Visibility', async ({ playground, report }) => {
    await openOption(playground, report, 'Visibility');
    const { hideButton, removed, zeroWidth, overlapped, transparent, invisible, notDisplayed, offscreen } = playground.visibility;

    await hideButton.click();

    await expect(removed).toHaveCount(0);
    await expect(zeroWidth).toBeHidden();
    await expect(overlapped.click({ timeout: 2_000 })).rejects.toThrow();
    await expect(transparent).toHaveCSS('opacity', '0');
    await expect(invisible).toBeHidden();
    await expect(notDisplayed).toBeHidden();
    await expect(offscreen).not.toBeInViewport();
    report('All seven buttons were confirmed hidden, each in its own way');
  });

  test('PG-14: Sample App', async ({ playground, report }) => {
    await openOption(playground, report, 'Sample App');
    const { username, password, loginButton, status } = playground.sampleApp;
    const user = value('sampleAppUser');

    await playground.common.enterText(username, user);
    await playground.common.enterText(password, value('sampleAppWrongPassword'));
    await loginButton.click();
    await expect(status).toHaveText('Invalid username/password');
    report('Wrong password was rejected');

    await playground.common.enterText(username, user);
    await playground.common.enterText(password, value('sampleAppPassword'));
    await loginButton.click();
    await expect(status).toHaveText(`Welcome, ${user}!`);
    report(`Logged in as ${user}`);

    await loginButton.click();
    await expect(status).toHaveText('User logged out.');
    report('Logged out');
  });

  test('PG-15: Mouse Over', async ({ playground, report }) => {
    await openOption(playground, report, 'Mouse Over');
    const { clickMeLink, clickCount, linkButton, linkButtonCount } = playground.mouseOver;

    await clickMeLink.hover();
    await clickMeLink.click();
    await clickMeLink.click();
    await expect(clickCount).toHaveText('2');

    await linkButton.hover();
    await linkButton.click();
    await expect(linkButtonCount).toHaveText('1');
    report('Both links kept working after being replaced on hover. Click counts are 2 and 1');
  });

  test('PG-16: Non-Breaking Space', async ({ playground, report }) => {
    await openOption(playground, report, 'Non-Breaking Space');

    await playground.nonBreakingSpace.button.click();

    expect(await playground.nonBreakingSpace.button.textContent()).toBe('My Button');
    report('Button with a non-breaking space in its text was found using a normal space');
  });

  test('PG-17: Overlapped Element', async ({ playground, report }) => {
    await openOption(playground, report, 'Overlapped Element');

    await playground.scrollOverlappedNameBoxIntoView();
    await playground.common.enterText(playground.overlapped.nameBox, value('overlappedName'));

    await expect(playground.overlapped.nameBox).toHaveValue(value('overlappedName'));
    report('Field was scrolled clear of the overlapping element and kept its text');
  });

  test('PG-18: Shadow DOM', async ({ playground, report }) => {
    await playground.simulateClipboard();
    await openOption(playground, report, 'Shadow DOM');
    const { generateButton, copyButton, guidField } = playground.shadowDom;

    await generateButton.click();
    await expect(guidField).toHaveValue(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    const guid = await playground.common.getTextValue(guidField);
    report(`GUID generated inside the shadow DOM: ${guid}`);

    await copyButton.click();

    await expect.poll(() => playground.getSimulatedClipboardText()).toBe(guid);
    report('Copy button sent the GUID to a simulated clipboard, because the site is HTTP only');
  });

  test('PG-19: Alerts', async ({ playground, report }) => {
    await openOption(playground, report, 'Alerts');
    const answer = value('promptAnswer');
    const dialogs = playground.common.collectDialogs(answer);

    await playground.alerts.alertButton.click();
    await expect.poll(() => dialogs).toEqual(['Today is a working day.\nOr less likely a holiday.']);
    report('Alert was shown and accepted');

    dialogs.length = 0;
    await playground.alerts.confirmButton.click();
    await expect.poll(() => dialogs).toEqual(['Today is Friday.\nDo you agree?', 'Yes']);
    report('Confirm was accepted and the page answered "Yes"');

    dialogs.length = 0;
    await playground.alerts.promptButton.click();
    await expect.poll(() => dialogs).toEqual([`Choose "cats" or 'dogs'.\nEnter your value:`, `User value: ${answer}`]);
    report(`Prompt was answered with "${answer}" and the page echoed it back`);
  });

  test('PG-20: File Upload', async ({ playground, report }) => {
    await openOption(playground, report, 'File Upload');
    const fileName = value('uploadFileName');

    await playground.uploadTextFile(fileName, value('uploadFileContent'));

    await expect(playground.upload.panel).toContainText(fileName);
    await expect(playground.upload.panel).toContainText('1 file(s) selected');
    report(`${fileName} was selected in the upload control inside the iframe`);
  });

  test('PG-21: Animated Button', async ({ playground, report }) => {
    await openOption(playground, report, 'Animated Button');

    await playground.animation.startButton.click();
    await playground.animation.movingButton.click();

    // Playwright waits for the button to stop moving, so its class no longer has "spin".
    await expect(playground.status).toHaveText("Moving Target clicked. It's class name is 'btn btn-primary'");
    report('Button was clicked only after the animation ended');
  });

  test('PG-22: Disabled Input', async ({ playground, report }) => {
    await openOption(playground, report, 'Disabled Input');
    const text = value('disabledInputText');

    await playground.disabledInput.enableButton.click();
    await expect(playground.disabledInput.textbox).toBeDisabled();

    await playground.common.enterText(playground.disabledInput.textbox, text);
    await playground.disabledInput.textbox.blur();

    await expect(playground.status).toHaveText(`Value changed to: ${text}`);
    report('Typing waited for the field to become enabled, then the value was accepted');
  });

  test('PG-23: Auto Wait', async ({ playground, report }) => {
    await openOption(playground, report, 'Auto Wait');
    const { elementType, visibleCheckbox, editableCheckbox, apply3sButton, target } = playground.autoWait;
    const text = value('autoWaitText');

    await visibleCheckbox.uncheck();
    await apply3sButton.click();
    await expect(target).toBeHidden();
    await target.click();
    await expect(playground.status).toHaveText('Target clicked.');
    report('Click waited for the hidden button to become visible');

    await playground.common.selectByLabel(elementType, 'Input');
    await editableCheckbox.uncheck();
    await apply3sButton.click();
    await expect(target).not.toBeEditable();
    await playground.common.enterText(target, text);
    await target.blur();
    await expect(playground.status).toHaveText(`Text: ${text}`);
    report('Typing waited for the read-only input to become editable');
  });

  test('PG-24: Frames', async ({ playground, report }) => {
    await openOption(playground, report, 'Frames');

    await playground.frames.outerEditButton.click();
    await expect(playground.frames.outerResult).toHaveText('Button pressed: Edit');
    report('Button in the outer frame was clicked');

    await playground.frames.innerSubmitButton.click();
    await expect(playground.frames.innerResult).toHaveText('Button pressed: Submit');
    report('Button in the nested inner frame was clicked');
  });

  test('PG-25: Geo Location', async ({ playground, report }) => {
    await openOption(playground, report, 'Geo Location');
    const latitude = Number(value('latitude'));
    const longitude = Number(value('longitude'));
    const expected = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

    await expect(playground.geolocation.location).toHaveText('Not requested');
    await playground.geolocation.requestButton.click();
    await expect(playground.geolocation.location).toHaveText('unavailable');
    report('Real location request was refused, as browsers do on HTTP pages, and the page said "unavailable"');

    await playground.simulateLocation(latitude, longitude);
    await playground.page.reload();
    await playground.geolocation.requestButton.click();
    await expect(playground.geolocation.location).toHaveText(expected);
    report(`With a simulated location, the page shows ${expected}`);
  });

  test('PG-26: Clear Input', async ({ playground, report }) => {
    await openOption(playground, report, 'Clear Input');
    const fields = await playground.clearInput.fields.all();

    for (const field of fields) {
      await playground.common.clearText(field);
    }

    await expect(playground.status).toHaveText('All fields are cleared!');
    report(`All ${fields.length} pre-filled fields were cleared`);
  });

  test('PG-27: Scroll to Click', async ({ playground, report }) => {
    await openOption(playground, report, 'Scroll to Click');
    const { pageButton, containerButton, nestedButton, hoverRow, hoverButton, progress } = playground.scrollToClick;

    await pageButton.click();
    await containerButton.click();
    await nestedButton.click();
    await hoverRow.hover();
    await hoverButton.click();

    await expect(progress).toHaveText('All buttons clicked!');
    report('All four buttons were clicked: page scroll, container scroll, nested scroll, hover to reveal');
  });

  test('PG-28: CSS Selectors', async ({ playground, report }) => {
    await openOption(playground, report, 'CSS Selectors');
    const css = playground.cssSelectors;

    await expect(css.byId).toHaveText('Primary Button');
    await expect(css.byClass).toHaveText('Third');
    await expect(css.byAttribute).toHaveText('Active');
    await playground.common.typeText(css.usernameByTestId, value('cssUsername'));
    report('ID, class, attribute and test ID selectors found the right elements');

    await expect(css.specialListItem).toHaveText('Item 2 (special)');
    await expect(css.adjacentSibling).toHaveText('Second paragraph (adjacent sibling)');
    await expect(css.generalSibling).toHaveText('Following span (general sibling)');
    await expect(css.nthChildCell).toHaveText('Row 3, Cell 2');
    report('Child, sibling and nth-child selectors found the right elements');

    await expect(css.visibleButton).toBeVisible();
    await expect(css.displayNoneButton).toBeHidden();
    await expect(css.visibilityHiddenButton).toBeHidden();
    report('Visible and hidden elements were told apart');

    await expect(css.deepShadowButton).toHaveText('Level 3 Button');
    await playground.common.enterText(css.deepShadowInput, value('cssDeepShadowText'));
    report('Elements three shadow DOM levels deep were reached');
  });

  test('PG-29: Select', async ({ playground, report }) => {
    await openOption(playground, report, 'Select');
    const { common } = playground;
    const { language, languageStatus, city, cityStatus, product, productStatus, colors, colorsStatus, fruits, fruitsStatus } = playground.select;

    await common.selectByLabel(language, value('language'));
    await expect(languageStatus).toHaveText(value('languageStatus'));
    report('Selected a language by its text');

    await common.selectByPattern(language, /^Pyth/);
    await expect(languageStatus).toHaveText(value('languagePatternStatus'));
    report('Selected a language by a regular expression');

    await common.selectByIndex(language, 0);
    await expect(languageStatus).toHaveText('Selected: none');
    report('Reset the language by its position in the list');

    await common.selectByPattern(city, new RegExp(value('city')));
    await expect(cityStatus).toHaveText(value('cityStatus'));
    report('Selected a city whose text has a non-breaking space');

    await common.selectByValue(product, value('productValue'));
    await expect(productStatus).toHaveText(value('productStatus'));
    report('Selected a product version by its value attribute');

    await common.selectMultiple(colors, ['Red', 'Blue']);
    await expect(colorsStatus).toHaveText('Selected: Red, Blue');
    report('Selected several colors');

    expect(await common.getSelectedLabels(fruits)).toEqual(['Apple', 'Cherry', 'Grape']);
    await common.addToSelection(fruits, 'Banana');
    await common.removeFromSelection(fruits, 'Apple');
    await expect(fruitsStatus).toHaveText('Selected: Banana, Cherry, Grape');
    report('Added one fruit to the pre-selected list and removed another');
  });
});
